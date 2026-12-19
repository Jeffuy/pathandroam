import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import htmlParser from "next/dist/compiled/node-html-parser/index.js";
import { canonical, origin, readJson, writeJson } from "./data.mjs";

const { parse } = htmlParser;
const slash = value => value.replace(/\/$/, "") || "/";
const directive = /(?:^|[\s,;])(?:noindex|none)(?=$|[\s,;])/i;
const maxBytes = 8_000_000;
const budget = (value, limit) => {
  assert.ok(Number.isInteger(value) && value >= 0 && value <= limit, "Invalid request limit");
  return value;
};

function onSite(value, source, base) {
  try {
    const url = new URL(value, source);
    if (url.origin === base && !url.username && !url.password) return url;
  } catch { /* Invalid and cross-origin references stay outside the crawl. */ }
  return null;
}
function htmlRoute(url) {
  return url && !url.search && /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/|$))*$/.test(url.pathname)
    ? slash(url.pathname) : null;
}
export function robotsAllows(text, route) {
  const groups = [];
  let group = { agents: [], rules: [] };
  for (const raw of text.split(/\r?\n/)) {
    const [, name, rawValue] = raw.split("#", 1)[0].match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/) || [];
    if (!name) continue;
    const type = name.toLowerCase(), value = rawValue.toLowerCase();
    if (type === "user-agent") {
      if (group.rules.length) { groups.push(group); group = { agents: [], rules: [] }; }
      group.agents.push(value);
    } else if (group.agents.length && ["allow", "disallow"].includes(type)) {
      group.rules.push({ allow: type === "allow", value: rawValue });
    }
  }
  groups.push(group);
  const specific = groups.filter(item => item.agents.includes("googlebot"));
  const rules = (specific.length ? specific : groups.filter(item => item.agents.includes("*"))).flatMap(item => item.rules);
  const matching = rules.filter(({ value }) => {
    if (!value) return false;
    const escaped = value.replace(/[.+?^{}()|[\]\\]/g, "\\$&")
      .replace(/\$(?!$)/g, "\\$&").replace(/\*/g, ".*");
    return new RegExp("^" + escaped).test(route);
  }).sort((a, b) => b.value.replace(/[*$]/g, "").length - a.value.replace(/[*$]/g, "").length ||
    Number(b.allow) - Number(a.allow));
  return matching[0]?.allow ?? true;
}

async function bodyOf(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0, text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      bytes += value.byteLength;
      if (bytes > maxBytes) throw new Error("Response exceeded size limit");
      text += decoder.decode(value, { stream: true });
    }
  } finally { await reader.cancel().catch(() => {}); }
}
async function request(base, url, method, fetcher) {
  assert.equal(url.origin, base, "Cross-origin monitoring request rejected");
  try {
    const response = await fetcher(url, { method, redirect: "manual", signal: AbortSignal.timeout(12000),
      headers: { "User-Agent": "PathAndRoam-Monitor/1.0" } });
    const text = response.ok && method === "GET" ? await bodyOf(response) : "";
    if (!text) await response.body?.cancel().catch(() => {});
    return { status: response.status, text, headers: response.headers };
  } catch (error) {
    return { status: null, error: error.name, text: "", headers: new Headers() };
  }
}

function inspectHtml(response, url, base) {
  const doc = parse(response.text, { comment: false });
  const title = doc.querySelector("title")?.text.trim();
  const metadata = doc.querySelectorAll("meta");
  const description = metadata.find(meta => meta.getAttribute("name")?.toLowerCase() === "description")?.getAttribute("content")?.trim();
  const canonicalLinks = doc.querySelectorAll("link").filter(link => /\bcanonical\b/i.test(link.getAttribute("rel") || ""));
  const robots = metadata.filter(meta => /^(robots|googlebot)$/i.test(meta.getAttribute("name") || ""))
    .map(meta => meta.getAttribute("content")).filter(Boolean);
  const main = doc.querySelector("main");
  const anchors = doc.querySelectorAll("a[href]");
  const affiliate = anchor => anchor.hasAttribute("data-affiliate-key") || /\bsponsored\b/i.test(anchor.getAttribute("rel") || "");
  const sponsored = anchors.filter(affiliate);
  const widgets = doc.querySelectorAll('[data-affiliate-widget="true"]');
  const links = [...new Set(anchors.filter(anchor => !affiliate(anchor)).map(anchor =>
    htmlRoute(onSite(anchor.getAttribute("href"), url, base))).filter(Boolean))];
  const images = (main || doc).querySelectorAll("img").map(img => ({
    url: onSite(img.getAttribute("src"), url, base)?.href, hasAlt: img.hasAttribute("alt"),
  }));
  const mainText = main?.text.trim() || "";
  const drive = doc.querySelectorAll("script").reduce((count, element) => {
    const marker = "travelpayouts-drive";
    const registrations = (element.innerHTML.match(/"id"\s*:\s*"travelpayouts-drive"/g) || []).length;
    return count + Number(element.getAttribute("id") === marker) + registrations;
  }, 0);
  return { title, description, canonical: canonicalLinks.map(link => link.getAttribute("href")), robots,
    declaredNoindex: directive.test([...robots, response.headers.get("x-robots-tag")].join(" ")),
    mainContent: Boolean(mainText), article: url.pathname.split("/").length === 4 && Boolean(main?.querySelector("article")),
    headings: doc.querySelectorAll("h1").length, links, images,
    sponsored: sponsored.length, widgets: widgets.length,
    disclosure: Boolean(doc.querySelector(".affiliate-disclosure")),
    invalidSponsored: sponsored.filter(anchor => !["sponsored", "nofollow", "noopener"].every(token =>
      String(anchor.getAttribute("rel") || "").split(/\s+/).includes(token))).length,
    driveRegistrations: drive };
}

export async function monitor({ target = origin, previous, inventory = [], limit = 25, assets = 5, extraLinks = 8,
  sitemapLimit = 5, fetcher = fetch } = {}) {
  const base = new URL(target).origin;
  assert.ok(base === origin || /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(base), "Use production canonical origin or loopback");
  limit = budget(limit, 100);
  assets = budget(assets, 20);
  extraLinks = budget(extraLinks, 20);
  sitemapLimit = budget(sitemapLimit, 10);
  assert.ok(limit && sitemapLimit, "At least one page and sitemap are required");
  const findings = [], sitemap = new Map(), sitemapFiles = new Set(), pages = Object.create(null);
  const record = (code, route, detail, severity = "error") => findings.push({ severity, code, route, detail });
  const get = (value, method = "GET") => request(base, new URL(value, base), method, fetcher);
  const robots = await get("/robots.txt");
  if (robots.status !== 200 || !/^\s*user-agent\s*:/im.test(robots.text)) {
    record("robots-unavailable", "/robots.txt", robots.status);
  }
  const sitemapHints = [...robots.text.matchAll(/^\s*sitemap\s*:\s*(\S+)/gim)].map(([, value]) => value);
  if (!sitemapHints.length) record("robots-sitemap-missing", "/robots.txt", null);
  const maps = new Set(sitemapHints.length ? sitemapHints : ["/sitemap.xml"]);
  for (const item of maps) {
    const url = onSite(item, base, base);
    if (!url || url.search || url.hash || !/\.xml$/i.test(url.pathname)) {
      record("invalid-sitemap-reference", "/robots.txt", null);
      continue;
    }
    if (sitemapFiles.has(url.href)) continue;
    if (sitemapFiles.size === sitemapLimit) {
      record("sitemap-budget", url.pathname, null);
      break;
    }
    sitemapFiles.add(url.href);
    const response = await get(url);
    const root = response.text.replace(/^\uFEFF/, "").trim().replace(/^<\?xml[^?]*\?>\s*/i, "");
    if (response.status !== 200 || !/^<(urlset|sitemapindex)(?:\s[^>]*)?>[\s\S]*<\/\1>\s*$/i.test(root)) {
      record("invalid-sitemap", url.pathname, response.status);
      continue;
    }
    if (/<sitemapindex\b/i.test(root)) {
      for (const loc of parse(root).querySelectorAll("sitemap > loc")) maps.add(loc.text.trim());
      continue;
    }
    for (const entry of parse(root).querySelectorAll("url")) {
      const loc = entry.querySelector("loc")?.text.trim();
      const resolved = loc && onSite(loc, url, base);
      const route = htmlRoute(resolved);
      if (!loc?.startsWith("https://") && !loc?.startsWith("http://") || !route || resolved.hash ||
        resolved.pathname !== route) {
        record("noncanonical-sitemap-url", url.pathname, null);
        continue;
      }
      if (sitemap.has(route)) record("duplicate-sitemap-url", route, null);
      sitemap.set(route, entry.querySelector("lastmod")?.text.trim() || null);
    }
  }
  if (!sitemap.has("/")) record("homepage-missing-from-sitemap", "/", null);
  const sitemapComplete = !findings.some(issue => issue.code.includes("sitemap") && issue.severity === "error");
  const before = previous?.site === base && previous?.sitemapComplete ? previous.sitemap : null;
  const added = before ? [...sitemap.keys()].filter(route => !Object.hasOwn(before, route)) : null;
  const removed = before && sitemapComplete ? Object.keys(before).filter(route => !sitemap.has(route)) : null;
  if (removed?.length) record("sitemap-urls-removed", "/sitemap.xml", removed.length, "review");
  if (added && sitemapComplete && Math.abs(sitemap.size - Object.keys(before).length) >= Math.max(3, Object.keys(before).length * 0.1)) {
    record("sitemap-count-changed", "/sitemap.xml", { before: Object.keys(before).length, now: sitemap.size }, "review");
  }
  const expected = new Map(inventory.filter(row => row.indexable).map(row => [new URL(canonical(row.url)).pathname, row]));
  if (sitemapComplete) {
    for (const route of expected.keys()) {
      if (!sitemap.has(route)) record("expected-article-missing-from-sitemap", route, null, "review");
    }
  }
  const queue = [...new Set(["/", ...(added || []), ...[...sitemap].sort((a, b) =>
    (b[1] || "").localeCompare(a[1] || "") || a[0].localeCompare(b[0])).map(([route]) => route), ...expected.keys()])];
  for (const route of queue.slice(0, limit)) {
    const url = new URL(route, base);
    const response = await get(url);
    if (response.status !== 200) {
      pages[route] = { status: response.status, links: [] };
      const location = onSite(response.headers.get("location") || "", url, base);
      record(response.status >= 300 && response.status < 400 ? "unexpected-redirect" : "page-unavailable",
        route, location && response.headers.has("location") ? location.pathname : response.status);
      continue;
    }
    if (!/\btext\/html\b/i.test(response.headers.get("content-type") || "")) {
      pages[route] = { status: response.status, links: [] };
      record("unexpected-content-type", route, null);
      continue;
    }
    const page = inspectHtml(response, url, base);
    pages[route] = { status: response.status, ...page };
    const declared = page.canonical[0];
    if (sitemap.has(route) && (page.canonical.length !== 1 || !/^https?:\/\//.test(declared || "") ||
      onSite(declared, url, base)?.href !== url.href)) record("canonical-mismatch", route, page.canonical.length);
    if (page.article && !page.images.length) record("article-without-images", route, null, "review");
    if (sitemap.has(route) && page.declaredNoindex) record("sitemap-page-noindex", route, null);
    if (sitemap.has(route) && !robotsAllows(robots.text, route)) record("robots-blocked-sitemap-url", route, null);
    if (!page.title || !page.description || page.headings !== 1 || !page.mainContent) record("incomplete-html-metadata-or-content", route, null);
    if (page.images.some(image => !image.hasAlt)) record("image-alt-missing", route, null);
    if ((page.sponsored || page.widgets) && !page.disclosure) record("affiliate-disclosure-missing", route, null);
    if (expected.get(route)?.providers?.length && !(page.sponsored || page.widgets)) record("affiliate-placement-missing", route, null);
    if (page.invalidSponsored) record("sponsored-rel-mismatch", route, page.invalidSponsored);
    if (page.driveRegistrations > 0) record("unexpected-drive-registration", route, page.driveRegistrations);
  }

  const links = [...new Set(Object.values(pages).flatMap(page => page.links))].filter(route => !queue.includes(route));
  for (const route of links.slice(0, extraLinks)) {
    const response = await get(route, "HEAD");
    if (response.status === 404 || response.status === 410) record("broken-internal-link", route, response.status);
    else if (response.status !== 200) record("internal-link-not-verified", route, response.status, "review");
  }
  const images = [...new Set(Object.values(pages).flatMap(page => (page.images || []).map(image => image.url))
    .filter(url => url && new URL(url).pathname.startsWith("/images/")))];
  for (const image of images.slice(0, assets)) {
    const response = await get(image, "HEAD");
    if (response.status !== 200 || !/^image\//.test(response.headers.get("content-type") || "")) {
      record("image-unavailable", new URL(image).pathname, response.status);
    }
  }
  const reach = new Set(["/"]);
  for (const route of reach) for (const link of pages[route]?.links || []) reach.add(link);
  const linkCoverageComplete = sitemapComplete && queue.length <= limit &&
    Object.values(pages).every(page => page.status === 200 && page.mainContent);
  const linkedByAnother = new Set(Object.entries(pages).flatMap(([route, page]) => page.links.filter(link => link !== route)));
  const orphanCandidates = linkCoverageComplete ? [...sitemap.keys()].filter(route => route !== "/" && !linkedByAnother.has(route)) : null;
  for (const route of orphanCandidates || []) record("no-incoming-links-in-sitemap-crawl", route, null, "review");
  return { site: base, checkedAt: new Date().toISOString(), sitemap: Object.fromEntries(sitemap), sitemapComplete,
    changes: { added, removed }, pages, findings,
    coverage: { pagesChecked: Object.keys(pages).length, pageLimit: limit, sitemapFiles: sitemapFiles.size,
      notCrawled: queue.slice(limit), linkedOutsideCrawl: links.length, extraLinksChecked: Math.min(links.length, extraLinks),
      imagesChecked: Math.min(images.length, assets), orphanCandidates,
      unreachableFromHome: linkCoverageComplete ? [...sitemap.keys()].filter(route => !reach.has(route)) : null } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({ options: {
    target: { type: "string" }, previous: { type: "string" }, inventory: { type: "string" }, output: { type: "string" },
    limit: { type: "string" }, assets: { type: "string" }, "extra-links": { type: "string" },
  } });
  const inventory = values.inventory ? (await readJson(values.inventory)).snapshots.flatMap(snapshot =>
    snapshot.dataset === "publications" ? snapshot.rows : []) : [];
  const result = await monitor({ target: values.target, previous: values.previous && await readJson(values.previous), inventory,
    limit: values.limit === undefined ? undefined : Number(values.limit),
    assets: values.assets === undefined ? undefined : Number(values.assets),
    extraLinks: values["extra-links"] === undefined ? undefined : Number(values["extra-links"]) });
  if (values.output) await writeJson(values.output, result);
  else console.log(JSON.stringify(result, null, 2));
  if (result.findings.some(issue => issue.severity === "error")) process.exitCode = 1;
}
