import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import matter from "gray-matter";
import { Marked, Renderer } from "marked";
import { affiliateContextLabel } from "../data/affiliates.js";
import { createPageMetadata } from "./seo.js";

const contentRoot = path.join(process.cwd(), "content");
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isValidSlug(value) {
  return typeof value === "string" && slugPattern.test(value);
}

function toArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function toDateString(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

function normalizeAffiliateLinks(value) {
  return toArray(value).map((entry) => ({
    key: String(entry?.key || ""),
    provider: String(entry?.provider || "").toLowerCase(),
    url: String(entry?.url || ""),
    label: String(entry?.label || ""),
    context: String(entry?.context || ""),
  }));
}

function normalizeAffiliateWidgets(value) {
  return toArray(value).map((entry) => ({
    key: String(entry?.key || ""),
    provider: String(entry?.provider || "").toLowerCase(),
    scriptSrc: String(entry?.scriptSrc || ""),
    label: String(entry?.label || ""),
    context: String(entry?.context || ""),
  }));
}

function normalizeMetadata(data) {
  return {
    title: String(data.title || ""),
    seoTitle: data.seoTitle ? String(data.seoTitle) : null,
    breadcrumbLabel: data.breadcrumbLabel ? String(data.breadcrumbLabel) : null,
    slug: String(data.slug || ""),
    description: String(data.description || ""),
    seoDescription: data.seoDescription ? String(data.seoDescription) : null,
    country: data.country ? String(data.country) : null,
    city: data.city ? String(data.city) : null,
    region: data.region ? String(data.region) : null,
    contentType: String(data.contentType || "article"),
    primaryKeyword: data.primaryKeyword ? String(data.primaryKeyword) : "",
    secondaryKeywords: toArray(data.secondaryKeywords).map(String),
    publishedAt: toDateString(data.publishedAt),
    updatedAt: toDateString(data.updatedAt),
    author: data.author ? String(data.author) : "",
    heroImage: data.heroImage ? String(data.heroImage) : null,
    heroAlt: data.heroAlt ? String(data.heroAlt) : "",
    heroIllustrative: data.heroIllustrative === true,
    routeStops: toArray(data.routeStops).map(String),
    planningFacts: toArray(data.planningFacts).map((item) => ({
      label: String(item?.label || ""),
      value: String(item?.value || ""),
    })).filter((item) => item.label && item.value),
    featured: data.featured === true,
    draft: data.draft !== false,
    noindex: data.noindex === true,
    affiliateDisclosure: data.affiliateDisclosure === true,
    affiliateKeys: toArray(data.affiliateKeys).map(String),
    primaryAffiliateKeys: toArray(data.primaryAffiliateKeys).map(String),
    commercialIntent: data.commercialIntent || null,
    commercialCtaException: String(data.commercialCtaException || ""),
    bookingIntro: String(data.bookingIntro || ""),
    bookingOptions: data.bookingOptions || {},
    stickyAffiliate: data.stickyAffiliate === true,
    affiliateLinks: normalizeAffiliateLinks(data.affiliateLinks),
    affiliateWidgets: normalizeAffiliateWidgets(data.affiliateWidgets),
    commercialPriority: Number.isInteger(data.commercialPriority)
      ? data.commercialPriority
      : null,
    relatedSlugs: toArray(data.relatedSlugs).map(String),
    relatedRoutes: toArray(data.relatedRoutes).map(String),
    topics: toArray(data.topics).map(String),
    sources: toArray(data.sources).map((source) =>
      typeof source === "string"
        ? { label: source, url: null, note: null }
        : {
            label: String(source.label || ""),
            url: source.url ? String(source.url) : null,
            note: source.note ? String(source.note) : null,
          },
    ),
  };
}

function headingId(value, seen) {
  const base = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "section";
  const count = seen.get(base) || 0;
  seen.set(base, count + 1);
  return count ? `${base}-${count + 1}` : base;
}

export function renderMarkdown(markdown) {
  const tableOfContents = [];
  const seenHeadings = new Map();
  const renderer = new Renderer();
  const renderTable = renderer.table;
  Object.assign(renderer, {
    heading(token) {
      const text = this.parser.parseInline(token.tokens);
      const id = headingId(token.text, seenHeadings);
      if (token.depth === 2 || token.depth === 3) {
        tableOfContents.push({ id, label: token.text, depth: token.depth });
      }
      return `<h${token.depth} id="${id}">${text}</h${token.depth}>\n`;
    },
    html(token) {
      return token.text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
    },
    table(token) {
      const wide = token.header.length > 2;
      const hint = wide ? '<p class="table-scroll-hint">Scroll to see all columns.</p>' : "";
      return `<div class="table-wrap">${hint}<div class="table-scroll${wide ? " table-scroll--wide" : ""}" role="region" aria-label="Comparison table" tabindex="0">${renderTable.call(this, token)}</div></div>`;
    },
  });
  const parser = new Marked({ gfm: true, renderer });

  return {
    html: parser.parse(markdown),
    tableOfContents,
  };
}

export function splitArticleOpening(html) {
  const paragraph = html.match(/^<p>[\s\S]*?<\/p>\s*/)?.[0];
  // Media and affiliate shortcodes keep their original render and tracking pipeline.
  if (!paragraph || /<img\b|\{\{affiliate-/.test(paragraph)) return { lead: null, body: html };
  return { lead: paragraph, body: html.slice(paragraph.length) };
}

const loadContentFile = cache(async (relativePath) => {
  const absolutePath = path.join(contentRoot, relativePath);

  try {
    const source = await readFile(absolutePath, "utf8");
    const { data, content } = matter(source);
    const metadata = normalizeMetadata(data);
    const routeSegments = relativePath.split(/[\\/]/);

    if (!metadata.title || !isValidSlug(metadata.slug)) {
      throw new Error(`Invalid content metadata: ${relativePath}`);
    }

    return {
      ...metadata,
      body: content,
      sourcePath: relativePath,
      countrySlug:
        metadata.contentType === "country" ? metadata.slug : routeSegments[1],
      citySlug:
        metadata.contentType === "article" ? routeSegments[2] : metadata.city ? metadata.slug : null,
    };
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
});

const loadRenderedContentFile = cache(async (relativePath) => {
  const entry = await loadContentFile(relativePath);
  return entry ? { ...entry, ...renderMarkdown(entry.body) } : null;
});

export async function getCountry(country) {
  if (!isValidSlug(country)) return null;
  const entry = await loadRenderedContentFile(path.join("countries", `${country}.md`));
  return entry?.contentType === "country" ? entry : null;
}

export async function getCity(country, city) {
  if (!isValidSlug(country) || !isValidSlug(city)) return null;
  const entry = await loadRenderedContentFile(path.join("cities", country, `${city}.md`));
  return entry?.contentType === "city" ? entry : null;
}

export async function getArticle(country, city, article) {
  if (![country, city, article].every(isValidSlug)) return null;
  const entry = await loadRenderedContentFile(
    path.join("articles", country, city, `${article}.md`),
  );
  return entry?.contentType === "article" ? entry : null;
}

async function listMarkdownFiles(directory, prefix = "") {
  let entries;

  try {
    entries = await readdir(path.join(contentRoot, directory, prefix), {
      withFileTypes: true,
    });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }

  const files = await Promise.all(
    entries.map(async (entry) => {
      const relative = path.join(prefix, entry.name);
      if (entry.isDirectory()) return listMarkdownFiles(directory, relative);
      return entry.isFile() && entry.name.endsWith(".md") ? [relative] : [];
    }),
  );

  return files.flat();
}

export const getAllContent = cache(async () => {
  const groups = await Promise.all(
    ["countries", "cities", "articles"].map(async (directory) => {
      const files = await listMarkdownFiles(directory);
      return Promise.all(
        files.map((file) =>
          loadContentFile(path.join(/* turbopackIgnore: true */ directory, file)),
        ),
      );
    }),
  );

  return groups.flat().filter(Boolean);
});

const getContentIndex = cache(async () => new Map(
  (await getAllContent()).map((entry) => [getContentRoute(entry), entry]),
));

export function resolveContentReference(entriesByRoute, source, reference) {
  if (reference.startsWith("/")) {
    return entriesByRoute.get(reference);
  }

  // Legacy slug references resolve against the closest geographic scope.
  const country = `/${source.countrySlug}`;
  const routes = [
    ...(source.citySlug ? [`${country}/${source.citySlug}/${reference}`] : []),
    `${country}/${reference}`,
    ...(source.countrySlug === reference ? [country] : []),
  ];
  return routes.map((route) => entriesByRoute.get(route)).find(Boolean);
}

export async function getRelatedContent(source) {
  const entries = await getContentIndex();
  const sourceRoute = getContentRoute(source);
  const related = [...source.relatedRoutes, ...source.relatedSlugs]
    .map((reference) => resolveContentReference(entries, source, reference))
    .filter((entry) => entry && !entry.draft && !entry.noindex && getContentRoute(entry) !== sourceRoute);
  return [...new Set(related)];
}

export const getPublicDestinations = cache(async () => {
  const entries = (await getAllContent()).filter((entry) => !entry.draft && !entry.noindex);
  const citiesWithArticles = new Set(entries
    .filter((entry) => entry.contentType === "article")
    .map((entry) => `/${entry.countrySlug}/${entry.citySlug}`));
  const cities = entries.filter((entry) => entry.contentType === "city" && citiesWithArticles.has(getContentRoute(entry)));
  const countriesWithCities = new Set(cities.map((entry) => entry.countrySlug));
  return {
    countries: entries.filter((entry) => entry.contentType === "country" && countriesWithCities.has(entry.slug)),
    cities,
  };
});

export function sortNewestContent(entries) {
  return [...entries].sort((a, b) =>
    String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")) ||
    a.title.localeCompare(b.title) ||
    getContentRoute(a).localeCompare(getContentRoute(b)),
  );
}

export function isPublishedMonetizedContent(entry) {
  return Boolean(
    entry &&
    !entry.draft &&
    !entry.noindex &&
    entry.commercialIntent !== "informational" &&
    (entry.affiliateLinks?.length || entry.affiliateWidgets?.length),
  );
}

export function commercialGuideLabel(entry) {
  if (entry.commercialIntent === "mixed") return entry.city;
  const primary = entry.affiliateLinks.find((link) => link.key === entry.primaryAffiliateKeys[0]);
  return affiliateContextLabel(primary?.context || entry.affiliateLinks[0]?.context || entry.affiliateWidgets[0]?.context);
}

export function sortCommercialContent(entries = []) {
  return [...entries].sort((a, b) => {
    const priorityA = Number.isInteger(a.commercialPriority) ? a.commercialPriority : Number.MAX_SAFE_INTEGER;
    const priorityB = Number.isInteger(b.commercialPriority) ? b.commercialPriority : Number.MAX_SAFE_INTEGER;
    return priorityA - priorityB ||
      String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")) ||
      a.title.localeCompare(b.title);
  });
}

export async function getCountryParams() {
  const entries = await getAllContent();
  return entries
    .filter((entry) => !entry.draft && entry.contentType === "country")
    .map((entry) => ({ country: entry.slug }));
}

export async function getCityParams() {
  const entries = await getAllContent();
  return entries
    .filter((entry) => !entry.draft && entry.contentType === "city")
    .map((entry) => ({ country: entry.countrySlug, city: entry.citySlug }));
}

export async function getArticleParams() {
  const entries = await getAllContent();
  return entries
    .filter((entry) => !entry.draft && entry.contentType === "article")
    .map((entry) => ({
      country: entry.countrySlug,
      city: entry.citySlug,
      article: entry.slug,
    }));
}

export function getContentMetadata(entry) {
  if (!entry || entry.draft) return {};
  return createPageMetadata({
    title: entry.seoTitle || entry.title,
    description: entry.seoDescription || entry.description,
    pathname: getContentRoute(entry),
    image: entry.heroImage,
    imageAlt: entry.heroAlt,
    type: entry.contentType === "article" ? "article" : "website",
    draft: entry.draft,
    noindex: entry.noindex,
  });
}

export function getContentRoute(entry) {
  if (entry.contentType === "country") return `/${entry.slug}`;
  if (entry.contentType === "city") return `/${entry.countrySlug}/${entry.slug}`;
  return `/${entry.countrySlug}/${entry.citySlug}/${entry.slug}`;
}
