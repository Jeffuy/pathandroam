import { access, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

const [
  { affiliateRegistry, isValidAffiliateUrl },
  { getAllContent, getContentMetadata, getContentRoute, getPublicDestinations, renderMarkdown, resolveContentReference },
  { default: createSitemap },
  { default: createRobots },
  { absoluteUrl, getCanonicalUrl, getRobotsMetadata, isSiteIndexable },
  { organizationStructuredData },
  { siteConfig },
  { isValidAffiliateWidgetUrl },
  { getEditorialImage },
  { guideTopics },
  { getAuthor },
  { affiliateNetwork },
] =
  await Promise.all([
    import("../data/affiliates.js"),
    import("../lib/content.js"),
    import("../app/sitemap.js"),
    import("../app/robots.js"),
    import("../lib/seo.js"),
    import("../lib/structured-data.js"),
    import("../lib/site-config.js"),
    import("../lib/affiliate-widget.js"),
    import("../data/editorial-images.js"),
    import("../data/navigation.js"),
    import("../data/authors.js"),
    import("../lib/analytics.js"),
  ]);

const contentRoot = path.join(process.cwd(), "content");
const appRoot = path.join(process.cwd(), "app");
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const errors = [];
const warnings = [];
const typeDirectory = { country: ["countries", 2], city: ["cities", 3], article: ["articles", 4] };

function addError(source, message) {
  errors.push(`${source}: ${message}`);
}

function toArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function validDate(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
    ? date
    : null;
}

function normalizeRoute(route) {
  if (!route || route === "/") return route || "/";
  return route.replace(/\/+$/, "");
}

function rawFrontmatterValue(source, field) {
  const frontmatter = source.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
  if (!frontmatter) return null;
  const match = frontmatter[1].match(new RegExp(`^${field}:\\s*(.*?)\\s*$`, "m"));
  if (!match) return null;
  return match[1].replace(/^(["'])(.*)\1$/, "$2");
}

async function listFiles(directory, matches) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return listFiles(entryPath, matches);
      return entry.isFile() && matches(entry.name) ? [entryPath] : [];
    }),
  );
  return nested.flat();
}

async function readEntries() {
  const files = await listFiles(contentRoot, (name) => name.endsWith(".md"));
  const entries = [];

  for (const file of files) {
    const sourcePath = path.relative(process.cwd(), file).replaceAll(path.sep, "/");
    try {
      const source = await readFile(file, "utf8");
      const { data, content } = matter(source);
      const relativeParts = path.relative(contentRoot, file).split(path.sep);
      entries.push({
        ...data,
        body: content,
        sourcePath,
        rawPublishedAt: rawFrontmatterValue(source, "publishedAt"),
        rawUpdatedAt: rawFrontmatterValue(source, "updatedAt"),
        countrySlug:
          data.contentType === "country" ? data.slug : relativeParts[1],
        citySlug:
          data.contentType === "article"
            ? relativeParts[2]
            : data.contentType === "city"
              ? data.slug
              : null,
      });
    } catch (error) {
      addError(sourcePath, `frontmatter could not be parsed (${error.message})`);
    }
  }

  return entries;
}

async function readStaticPages() {
  const files = await listFiles(appRoot, (name) => name === "page.js");
  const pages = [];

  for (const file of files) {
    const relativePath = path.relative(appRoot, file);
    const segments = path.dirname(relativePath).split(path.sep);
    if (segments.some((segment) => segment.startsWith("["))) continue;
    const routeSegments = segments.filter(
      (segment) => segment !== "." && !/^\(.*\)$/.test(segment),
    );
    const route = normalizeRoute(`/${routeSegments.join("/")}`);
    const source = await readFile(file, "utf8");
    pages.push({
      route,
      sourcePath: path.relative(process.cwd(), file).replaceAll(path.sep, "/"),
      noindex: /\bnoindex\s*:\s*true\b/.test(source),
    });
  }

  return pages;
}

const entries = await readEntries();
const staticPages = await readStaticPages();
const configuredOrigin = new URL(siteConfig.siteUrl).origin;
if (configuredOrigin !== "https://www.pathandroam.com") {
  addError("seo", "canonical origin must be the official production domain");
}
const routeSources = new Map();
const titleSources = new Map();
const descriptionSources = new Map();
const siteIndexable = isSiteIndexable();

for (const page of staticPages) {
  const previousSource = routeSources.get(page.route);
  if (previousSource) {
    addError(page.sourcePath, `duplicate route "${page.route}" (also in ${previousSource})`);
  } else {
    routeSources.set(page.route, page.sourcePath);
  }
}

for (const entry of entries) {
  const source = entry.sourcePath;
  const title = typeof entry.title === "string" ? entry.title.trim() : "";
  const description =
    typeof entry.description === "string" ? entry.description.trim() : "";
  const slug = typeof entry.slug === "string" ? entry.slug.trim() : "";
  const draft = entry.draft !== false;
  const noindex = entry.noindex === true;

  if (!title) addError(source, "missing title");
  if (!description) addError(source, "missing description");
  if (entry.seoTitle !== undefined && !String(entry.seoTitle).trim()) {
    addError(source, "empty seoTitle override");
  }
  if (entry.seoDescription !== undefined && !String(entry.seoDescription).trim()) {
    addError(source, "empty seoDescription override");
  }
  const seoTitle = String(entry.seoTitle || title).trim();
  const seoDescription = String(entry.seoDescription || description).trim();
  if (`${seoTitle} | ${siteConfig.name}`.length > 70) {
    warnings.push(`${source}: long search title; review likely truncation without sacrificing clarity`);
  }
  if (seoDescription.length < 70 || seoDescription.length > 200) {
    warnings.push(`${source}: review search description length and usefulness`);
  }
  if (!draft && !noindex) {
    for (const [value, sources, field] of [[seoTitle, titleSources, "search title"], [seoDescription, descriptionSources, "search description"]]) {
      if (sources.has(value)) addError(source, `duplicate ${field} (also in ${sources.get(value)})`);
      else sources.set(value, source);
    }
  }
  const [directory, ...segments] = source.slice("content/".length, -".md".length).split("/");
  const [expectedDirectory, expectedDepth] = typeDirectory[entry.contentType] || [];
  if (directory !== expectedDirectory || segments.length !== expectedDepth - 1 ||
    segments.at(-1) !== slug || !segments.every((segment) => slugPattern.test(segment))) {
    addError(source, "content type, slugs and directory must match the public route");
  }
  const { html } = renderMarkdown(entry.body);
  entry.auditHtml = html;
  if (/<h1\b/.test(html)) {
    addError(source, "Markdown contains an H1 in addition to the page title");
  }
  if (!slugPattern.test(slug)) addError(source, "missing or invalid slug");
  if (entry.heroImage && !String(entry.heroAlt || "").trim()) {
    addError(source, "missing heroAlt for heroImage");
  }
  if (!draft && !entry.heroImage) addError(source, "published content requires a hero image");
  if (!draft && !getAuthor(entry.author)) addError(source, "published content requires a known author");
  if (!String(entry.country || "").trim() ||
    (entry.contentType !== "country" && !String(entry.city || "").trim())) {
    addError(source, "missing country or city name");
  }

  for (const [image, illustrative, registryRequired] of [
    ...(entry.heroImage ? [[entry.heroImage, entry.heroIllustrative === true, false]] : []),
    ...[...html.matchAll(/<img\b[^>]*\bsrc="([^"]*)"[^>]*\balt="([^"]*)"/g)].map(([, image, alt]) => {
      if (!alt.trim()) addError(source, `missing alt text for "${image}"`);
      return [image, false, true];
    }),
    ...Object.values(entry.bookingOptions || {}).filter((option) => option?.image)
      .map((option) => [option.image, false, true]),
  ]) {
    if (!/^\/images\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:webp|avif|png|jpe?g)$/i.test(image)) {
      addError(source, `invalid local editorial image path "${image}"`);
      continue;
    }
    try {
      await access(path.join(process.cwd(), "public", image));
    } catch {
      addError(source, `missing editorial image "${image}"`);
    }
    const record = getEditorialImage(image);
    if (!record?.illustrative && (registryRequired || !illustrative) &&
      !["author", "sourceUrl", "license", "licenseUrl"].every((key) => record?.credit?.[key])) {
      addError(source, `editorial image "${image}" needs a credit or illustrative label`);
    }
  }

  const publishedAt = entry.rawPublishedAt
    ? validDate(entry.rawPublishedAt)
    : entry.publishedAt
      ? validDate(entry.publishedAt)
      : null;
  const updatedAt = entry.rawUpdatedAt
    ? validDate(entry.rawUpdatedAt)
    : entry.updatedAt
      ? validDate(entry.updatedAt)
      : null;
  if (entry.rawPublishedAt && !publishedAt) addError(source, "invalid publishedAt date");
  if (!draft && !publishedAt) addError(source, "published content requires a publication date");
  if (entry.rawUpdatedAt && !updatedAt) addError(source, "invalid updatedAt date");
  if (publishedAt && updatedAt && updatedAt < publishedAt) {
    addError(source, "updatedAt is earlier than publishedAt");
  }
  if (entry.commercialPriority !== undefined && !Number.isInteger(entry.commercialPriority)) {
    addError(source, "commercialPriority must be an integer");
  }

  try {
    const route = normalizeRoute(getContentRoute(entry));
    entry.auditRoute = route;
    const previousSource = routeSources.get(route);
    if (previousSource) {
      addError(source, `duplicate route "${route}" (also in ${previousSource})`);
    } else {
      routeSources.set(route, source);
    }
  } catch (error) {
    addError(source, `route could not be created (${error.message})`);
  }
}

const publishedRoutes = new Set([
  ...staticPages.map((page) => page.route),
  ...entries.filter((entry) => entry.draft === false).map((entry) => entry.auditRoute),
]);
const entriesByRoute = new Map(entries.map((entry) => [entry.auditRoute, entry]));
const { countries, cities } = await getPublicDestinations();
const destinationRoutes = new Set([...countries, ...cities].map(getContentRoute));

for (const entry of entries) {
  if (entry.draft === false) {
    if (entry.contentType !== "country") {
      const parentRoute = entry.contentType === "city" ? `/${entry.countrySlug}` : `/${entry.countrySlug}/${entry.citySlug}`;
      const parent = entriesByRoute.get(parentRoute);
      if (!parent || parent.draft !== false || (entry.noindex !== true && parent.noindex === true)) {
        addError(entry.sourcePath, `missing or unpublished parent hub "${parentRoute}"`);
      } else if (parent.country !== entry.country || (entry.contentType === "article" && parent.city !== entry.city)) {
        addError(entry.sourcePath, `country or city name differs from parent hub "${parentRoute}"`);
      }
    }
    if (entry.contentType !== "article" && entry.noindex !== true && !destinationRoutes.has(entry.auditRoute)) {
      addError(entry.sourcePath, "indexable destination hub has no indexable city articles");
    }
    for (const match of entry.auditHtml.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
      const target = new URL(match[1].replaceAll("&amp;", "&"), absoluteUrl(entry.auditRoute));
      if (target.origin !== configuredOrigin) {
        if (affiliateNetwork(target.href)) addError(entry.sourcePath, "sponsored URL in prose must use an affiliate shortcode");
        continue;
      }
      const route = normalizeRoute(target.pathname);
      if (!publishedRoutes.has(route)) addError(entry.sourcePath, `broken or unpublished internal link "${match[1]}"`);
    }
  }
  for (const match of String(entry.body || "").matchAll(/\]\((\/[^)\s?#]*\/)(?:[?#][^)]*)?\)/g)) {
    if (match[1] !== "/" && !/\.[a-z0-9]+\/$/i.test(match[1])) {
      addError(entry.sourcePath, `internal link has a trailing slash "${match[1]}"`);
    }
  }
  const relatedRoutes = toArray(entry.relatedRoutes).map(String);
  for (const route of relatedRoutes) {
    if (!/^\/[a-z0-9-]+(?:\/[a-z0-9-]+){0,2}$/.test(route)) {
      addError(entry.sourcePath, `relatedRoutes requires a full public path, got "${route}"`);
    }
  }
  const resolvedRoutes = new Set();
  for (const reference of [...relatedRoutes, ...toArray(entry.relatedSlugs).map(String)]) {
    const related = resolveContentReference(entriesByRoute, entry, reference);
    if (!related || entry.auditRoute === related.auditRoute || resolvedRoutes.has(related.auditRoute)) {
      addError(entry.sourcePath, `broken, duplicate or self-referencing related guide "${reference}"`);
    } else if (entry.draft === false && (related.draft !== false || related.noindex === true)) {
      addError(entry.sourcePath, `related reference points to unpublished or noindex content "${reference}"`);
    } else {
      resolvedRoutes.add(related.auditRoute);
    }
  }
  const topics = toArray(entry.topics).map(String);
  if (new Set(topics).size !== topics.length || topics.some((topic) => !Object.hasOwn(guideTopics, topic))) {
    addError(entry.sourcePath, "topics must be distinct registered guide topics");
  }
  for (const affiliateKey of toArray(entry.affiliateKeys).map(String)) {
    if (!affiliateRegistry[affiliateKey]) {
      addError(entry.sourcePath, `unknown affiliate key "${affiliateKey}"`);
    }
  }

  const articleAffiliateKeys = new Set();
  const articleLinkKeys = new Set();
  const articleWidgetKeys = new Set();
  const affiliateLinks = toArray(entry.affiliateLinks);
  const affiliateWidgets = toArray(entry.affiliateWidgets);

  for (const link of affiliateLinks) {
    const key = String(link?.key || "");
    const provider = String(link?.provider || "").toLowerCase();
    if (!slugPattern.test(key)) addError(entry.sourcePath, `invalid article affiliate key "${key}"`);
    if (!key || articleAffiliateKeys.has(key)) {
      addError(entry.sourcePath, `missing or duplicate article affiliate key "${key}"`);
    }
    articleAffiliateKeys.add(key);
    articleLinkKeys.add(key);
    if (!affiliateRegistry[provider]) {
      addError(entry.sourcePath, `unknown article affiliate provider "${provider}"`);
    }
    if (!isValidAffiliateUrl(link?.url)) {
      addError(entry.sourcePath, `article affiliate "${key}" requires a valid HTTPS URL`);
    }
    if (!String(link?.label || "").trim()) {
      addError(entry.sourcePath, `article affiliate "${key}" is missing a label`);
    }
    if (!String(link?.context || "").trim()) addError(entry.sourcePath, `affiliate "${key}" needs a service context`);
  }

  for (const widget of affiliateWidgets) {
    const key = String(widget?.key || "");
    const provider = String(widget?.provider || "").toLowerCase();
    if (!slugPattern.test(key)) addError(entry.sourcePath, `invalid article affiliate key "${key}"`);
    if (!key || articleAffiliateKeys.has(key)) {
      addError(entry.sourcePath, `missing or duplicate article affiliate key "${key}"`);
    }
    articleAffiliateKeys.add(key);
    articleWidgetKeys.add(key);
    if (!affiliateRegistry[provider]) {
      addError(entry.sourcePath, `unknown article affiliate provider "${provider}"`);
    }
    if (!isValidAffiliateWidgetUrl(widget?.scriptSrc)) {
      addError(entry.sourcePath, `affiliate widget "${key}" requires an approved HTTPS script URL`);
    }
    if (!String(widget?.label || "").trim()) {
      addError(entry.sourcePath, `affiliate widget "${key}" is missing a label`);
    }
    if (!String(widget?.context || "").trim()) addError(entry.sourcePath, `widget "${key}" needs a service context`);
  }

  const primaryAffiliateKeySet = new Set();
  for (const primaryKeyValue of toArray(entry.primaryAffiliateKeys)) {
    const primaryKey = String(primaryKeyValue || "");
    if (!slugPattern.test(primaryKey)) {
      addError(entry.sourcePath, `invalid primary affiliate key "${primaryKey}"`);
    }
    if (primaryAffiliateKeySet.has(primaryKey)) {
      addError(entry.sourcePath, `duplicate primary affiliate key "${primaryKey}"`);
    }
    primaryAffiliateKeySet.add(primaryKey);
    if (articleWidgetKeys.has(primaryKey)) {
      addError(entry.sourcePath, `primary affiliate key "${primaryKey}" references a widget`);
    } else if (!articleLinkKeys.has(primaryKey)) {
      addError(entry.sourcePath, `primary affiliate key "${primaryKey}" is not defined in affiliateLinks`);
    }
  }
  if (primaryAffiliateKeySet.size > 2) addError(entry.sourcePath, "only two primary affiliate CTAs can be rendered");
  if (entry.contentType === "article" && entry.draft === false &&
    !["commercial", "mixed", "informational"].includes(entry.commercialIntent)) {
    addError(entry.sourcePath, "published articles require a commercialIntent");
  }
  if (entry.stickyAffiliate === true && (entry.commercialIntent !== "commercial" || !primaryAffiliateKeySet.size)) {
    addError(entry.sourcePath, "stickyAffiliate requires commercial intent and a primary affiliate link");
  }
  if (entry.commercialIntent === "commercial" && !affiliateLinks.length) {
    if (!affiliateWidgets.length || !String(entry.commercialCtaException || "").trim()) {
      addError(entry.sourcePath, "commercial article requires a direct affiliate or a documented widget-only exception");
    } else {
      warnings.push(`${entry.sourcePath}: widget-only commercial placement; review the direct-CTA exception`);
    }
  }
  if (entry.bookingOptions && (Array.isArray(entry.bookingOptions) || typeof entry.bookingOptions !== "object")) {
    addError(entry.sourcePath, "bookingOptions must be keyed by primary affiliate key");
  }
  for (const [key, option] of Object.entries(entry.bookingOptions || {})) {
    if (!primaryAffiliateKeySet.has(key) || !option?.title?.trim?.() || !option?.description?.trim?.() ||
      (option.details !== undefined && !option.details?.trim?.())) {
      addError(entry.sourcePath, `booking option "${key}" requires a primary affiliate, title and description`);
    }
  }

  if ((affiliateLinks.length || affiliateWidgets.length) && entry.affiliateDisclosure !== true) {
    addError(entry.sourcePath, "article affiliate configuration requires disclosure");
  }

  const markdown = String(entry.body || "");
  const rendered = entry.auditHtml;
  const placedKeys = new Set(primaryAffiliateKeySet);
  for (const match of markdown.matchAll(/\{\{\s*affiliate[^\n]*/gi)) {
    const parsed = match[0].trim().match(/^\{\{affiliate-(link|widget):([a-z0-9]+(?:-[a-z0-9]+)*)\}\}$/);
    if (!parsed || !rendered.includes(`<p>${parsed[0]}</p>`)) {
      addError(entry.sourcePath, "affiliate shortcode must be valid and on its own paragraph");
      continue;
    }
    const [, type, key] = parsed;
    if (type === "link" && articleWidgetKeys.has(key)) {
      addError(entry.sourcePath, `link placeholder "${key}" references a widget definition`);
    } else if (type === "widget" && articleLinkKeys.has(key)) {
      addError(entry.sourcePath, `widget placeholder "${key}" references a link definition`);
    } else if (!articleAffiliateKeys.has(key)) {
      addError(entry.sourcePath, `${type} placeholder references undefined affiliate key "${key}"`);
    }
    placedKeys.add(key);
  }
  if (entry.draft === false) {
    for (const key of articleAffiliateKeys) {
      if (!placedKeys.has(key)) addError(entry.sourcePath, `configured affiliate "${key}" has no rendered placement`);
    }
  }
}

for (const directory of [appRoot, path.join(process.cwd(), "components"), path.join(process.cwd(), "data")]) {
  for (const file of await listFiles(directory, (name) => name.endsWith(".js"))) {
    const source = await readFile(file, "utf8");
    for (const match of source.matchAll(/\bhref\s*(?::|=)\s*["'`](\/[^"'`?#]*\/)["'`]/g)) {
      if (match[1] !== "/" && !/\.[a-z0-9]+\/$/i.test(match[1])) {
        addError(path.relative(process.cwd(), file), `internal link has a trailing slash "${match[1]}"`);
      }
    }
  }
}

const organization = organizationStructuredData();
if (organization.logo !== absoluteUrl("/icon.svg") || organization["@id"] !== absoluteUrl("/#organization")) {
  addError("structured-data", "Organization logo or ID is not on the configured origin");
}
if (getCanonicalUrl("/ireland") !== (siteIndexable ? absoluteUrl("/ireland") : undefined) || getRobotsMetadata().index !== siteIndexable) {
  addError("seo", "canonical or robots metadata does not match the deployment indexing policy");
}

for (const entry of await getAllContent()) {
  const metadata = getContentMetadata(entry);
  const url = absoluteUrl(getContentRoute(entry));
  if (siteIndexable && !entry.draft && !entry.noindex &&
    (metadata.alternates?.canonical !== url || metadata.openGraph?.url !== url || !metadata.robots?.index)) {
    addError(entry.sourcePath, "published page is not self-canonical and indexable");
  }
  if (!entry.draft && (!siteIndexable || entry.noindex) && (metadata.alternates?.canonical || metadata.robots?.index)) {
    addError(entry.sourcePath, "noindex page has an indexable canonical");
  }
}

const robots = createRobots();
if (siteIndexable && (robots.sitemap !== absoluteUrl("/sitemap.xml") || robots.host !== siteConfig.siteUrl ||
  !robots.rules.some((rule) => rule.userAgent === "*" && rule.allow === "/"))) {
  addError("robots", "production crawl rules or sitemap do not use the configured origin");
}
if (!siteIndexable && (robots.sitemap || !robots.rules.some((rule) => rule.userAgent === "*" && rule.disallow === "/"))) {
  addError("robots", "nonproduction deployment must block crawling and omit the sitemap");
}

for (const [registryKey, affiliate] of Object.entries(affiliateRegistry)) {
  if (affiliate.enabled && !String(affiliate.url || "").trim()) {
    addError(`affiliate:${registryKey}`, "enabled entry is missing a URL");
  } else if (affiliate.enabled && !isValidAffiliateUrl(affiliate.url)) {
    addError(`affiliate:${registryKey}`, "enabled entry requires a valid HTTPS URL");
  }
}

try {
  const sitemapEntries = await createSitemap();
  const sitemapRoutes = new Map();

  for (const sitemapEntry of sitemapEntries) {
    const sitemapUrl = new URL(sitemapEntry.url);
    const route = sitemapUrl.pathname;
    if (sitemapUrl.origin !== configuredOrigin || sitemapUrl.toString() !== absoluteUrl(route) ||
      (route !== "/" && route.endsWith("/"))) {
      addError("sitemap", `noncanonical URL "${sitemapEntry.url}"`);
    }
    if (sitemapRoutes.has(route)) {
      addError("sitemap", `duplicate route "${route}"`);
    } else {
      sitemapRoutes.set(route, sitemapEntry.url);
    }
  }

  for (const entry of entries) {
    const draft = entry.draft !== false;
    const noindex = entry.noindex === true;
    if ((!siteIndexable || draft || noindex) && sitemapRoutes.has(entry.auditRoute)) {
      addError(entry.sourcePath, "draft/noindex route is included in sitemap");
    } else if (siteIndexable && !draft && !noindex && !sitemapRoutes.has(entry.auditRoute)) {
      addError(entry.sourcePath, "published route is missing from sitemap");
    }
  }
  for (const page of staticPages) {
    if ((!siteIndexable || page.noindex) && sitemapRoutes.has(page.route)) {
      addError(page.sourcePath, "noindex route is included in sitemap");
    } else if (siteIndexable && !page.noindex && (page.route !== "/contact" || siteConfig.contactEmail) &&
      !sitemapRoutes.has(page.route)) {
      addError(page.sourcePath, "indexable page is missing from sitemap");
    }
  }
} catch (error) {
  addError("sitemap", `could not be generated (${error.message})`);
}

if (warnings.length) process.stdout.write(`${warnings.map((warning) => `SEO note: ${warning}`).join("\n")}\n`);
if (errors.length) {
  process.stderr.write(
    `SEO audit failed with ${errors.length} error(s):\n${errors.map((error) => `- ${error}`).join("\n")}\n`,
  );
  process.exitCode = 1;
} else {
  process.stdout.write(`SEO audit passed (${entries.length} content files checked).\n`);
}
