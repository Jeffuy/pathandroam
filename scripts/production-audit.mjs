import assert from "node:assert/strict";
import { get as httpGet } from "node:http";
import { get as httpsGet } from "node:https";
import { getAllContent, getContentRoute } from "../lib/content.js";
import { siteConfig } from "../lib/site-config.js";
import createSitemap from "../app/sitemap.js";

const base = process.argv[2] || "http://localhost:3100";
const entries = (await getAllContent()).filter(entry => !entry.draft);
const sitemap = await createSitemap();
const noindexRoutes = new Set(["/cookies", "/privacy", "/terms"]);
const routes = [...new Set(["/", ...noindexRoutes, ...sitemap.map(entry => new URL(entry.url).pathname), ...entries.map(getContentRoute)])];
const decode = value => value.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&#39;", "'");
const attributes = tag => Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(match => [match[1], decode(match[2])]));
const drive = "https://emrld.ltd/NTU5ODY5.js?t=559869";

for (const route of routes) {
  const response = await fetch(new URL(route, base));
  assert.equal(response.status, 200, route);
  const html = await response.text();
  const links = [...html.matchAll(/<link\b[^>]*>/g)].map(match => attributes(match[0]));
  const meta = [...html.matchAll(/<meta\b[^>]*>/g)].map(match => attributes(match[0]));
  const entry = entries.find(entry => getContentRoute(entry) === route);
  const noindex = entry?.noindex || noindexRoutes.has(route);
  const canonical = links.filter(link => link.rel === "canonical");
  assert.equal(canonical.length, noindex ? 0 : 1, `${route}: canonical count`);
  if (!noindex) assert.equal(new URL(canonical[0].href).href, `${siteConfig.siteUrl}${route}`, route);
  assert.equal(meta.filter(tag => tag.property === "og:url").length, 1, `${route}: OG URL count`);
  assert.equal(new URL(meta.find(tag => tag.property === "og:url").content).href, `${siteConfig.siteUrl}${route}`, route);
  assert.match(meta.find(tag => tag.name === "robots").content, noindex ? /noindex/ : /\bindex\b/, route);
  assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1, `${route}: H1`);
  assert.ok(meta.find(tag => tag.name === "description")?.content, `${route}: description`);
  assert.ok(meta.find(tag => tag.name === "twitter:card"), `${route}: Twitter metadata`);
  assert.ok(html.includes(drive), `${route}: Drive loader`);
  for (const match of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    const data = JSON.parse(match[1]);
    for (const node of Array.isArray(data) ? data : [data]) {
      assert.ok(node["@type"], `${route}: structured data type`);
      if (node.url) assert.equal(new URL(node.url).origin, siteConfig.siteUrl, `${route}: schema origin`);
      if (node["@type"] === "Article") {
        assert.equal(node.datePublished, entry.publishedAt);
        assert.equal(node.dateModified, entry.updatedAt || entry.publishedAt);
        assert.equal(node.author["@id"], `${siteConfig.siteUrl}/authors/mara-vale#person`);
      }
    }
  }
  const anchors = [...html.matchAll(/<a\b[^>]*>/g)].map(match => attributes(match[0]));
  for (const affiliate of entry?.affiliateLinks || []) {
    const buttons = anchors.filter(anchor => anchor["data-affiliate-key"] === affiliate.key);
    assert.ok(buttons.length, `${route}: missing affiliate ${affiliate.key}`);
    for (const button of buttons) {
      assert.equal(button.href, affiliate.url, `${route}: affiliate URL changed`);
      assert.equal(button.rel, "sponsored nofollow noopener", route);
      assert.ok(button["data-affiliate-placement"], `${route}: placement attribution`);
    }
  }
  for (const match of html.matchAll(/<img\b[^>]*>/g)) {
    const image = attributes(match[0]);
    assert.ok(image.alt, `${route}: image alt`);
    assert.ok(!image.src.includes("/_next/image"), `${route}: image transformations`);
  }
}

for (const route of ["/missing-country", "/ireland/missing-city", "/ireland/limerick/missing-article"]) {
  const response = await fetch(new URL(route, base));
  assert.equal(response.status, 404, route);
  assert.match(await response.text(), /noindex/, route);
}
for (const route of (await getAllContent()).filter(entry => entry.draft).map(getContentRoute)) {
  assert.equal((await fetch(new URL(route, base))).status, 404, route);
}
const robots = await (await fetch(new URL("/robots.txt", base))).text();
assert.match(robots, /Allow: \//);
assert.ok(!robots.includes("Disallow: /"));
assert.ok(robots.includes(`${siteConfig.siteUrl}/sitemap.xml`));
const xml = await (await fetch(new URL("/sitemap.xml", base))).text();
for (const entry of sitemap) assert.ok(xml.includes(`<loc>${entry.url}</loc>`), entry.url);
const trailing = await fetch(new URL("/ireland/?test=1", base), { redirect: "manual" });
assert.equal(trailing.status, 308);
assert.equal(new URL(trailing.headers.get("location"), base).pathname, "/ireland");
assert.equal(new URL(trailing.headers.get("location"), base).search, "?test=1");
for (const route of ["/", "/ireland", "/ireland/"]) {
  const response = await new Promise((resolve, reject) => {
    const get = base.startsWith("https:") ? httpsGet : httpGet;
    get(new URL(`${route}?test=1`, base), { headers: { host: "pathandroam.com" } }, response => {
      response.resume();
      resolve(response);
    }).on("error", reject);
  });
  assert.equal(response.statusCode, 308, `${route}: apex redirect`);
  const location = new URL(response.headers.location);
  assert.equal(location.origin, siteConfig.siteUrl);
  assert.equal(location.pathname, route === "/" ? "/" : "/ireland");
  assert.equal(location.search, "?test=1");
}
const image = await fetch(new URL("/images/limerick/river-shannon.webp", base));
assert.match(image.headers.get("cache-control"), /max-age=86400/);
assert.ok(!image.headers.get("cache-control").includes("immutable"));
console.log(`Production HTTP audit passed (${routes.length} pages; metadata, links, schema, affiliates, images and 404s).`);
