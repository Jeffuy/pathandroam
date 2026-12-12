import assert from "node:assert/strict";
import { get as httpGet } from "node:http";
import { get as httpsGet } from "node:https";
import { getAllContent, getContentRoute } from "../lib/content.js";
import { siteConfig } from "../lib/site-config.js";
import { isSiteIndexable } from "../lib/seo.js";
import createSitemap from "../app/sitemap.js";
import { auditRenderedVoice } from "./editorial-voice-audit.mjs";

const base = process.argv[2] || "http://localhost:3100";
const entries = (await getAllContent()).filter(entry => !entry.draft);
const sitemap = await createSitemap();
const noindexRoutes = new Set(["/cookies", "/privacy", "/terms", ...entries.filter(entry => entry.noindex).map(getContentRoute)]);
const indexableDeployment = isSiteIndexable();
const staticRoutes = ["/", "/about", "/authors/mara-vale", "/editorial-policy", "/affiliate-disclosure", ...(siteConfig.contactEmail ? ["/contact"] : [])];
const routes = [...new Set([...staticRoutes, ...noindexRoutes, ...sitemap.map(entry => new URL(entry.url).pathname), ...entries.map(getContentRoute)])];
const routeSet = new Set(routes);
const entriesByRoute = new Map(entries.map(entry => [getContentRoute(entry), entry]));
const decode = value => value.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&#39;", "'");
const attributes = tag => Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(match => [match[1], decode(match[2])]));
const drive = "https://emrld.ltd/NTU5ODY5.js?t=559869";
const textContent = value => decode(value.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();
const titles = new Map();
const descriptions = new Map();
const fragments = [];
const renderedIds = new Map();
const outgoing = new Map();

for (const route of routes) {
  const response = await fetch(new URL(route, base));
  assert.equal(response.status, 200, route);
  const html = await response.text();
  assert.deepEqual(auditRenderedVoice(html, route), [], `${route}: rendered copy contains internal notes or placeholders`);
  const links = [...html.matchAll(/<link\b[^>]*>/g)].map(match => attributes(match[0]));
  const meta = [...html.matchAll(/<meta\b[^>]*>/g)].map(match => attributes(match[0]));
  const entry = entriesByRoute.get(route);
  const noindex = !indexableDeployment || entry?.noindex || noindexRoutes.has(route);
  if (!indexableDeployment) assert.match(response.headers.get("x-robots-tag") || "", /noindex/, `${route}: nonproduction indexing header`);
  const canonical = links.filter(link => link.rel === "canonical");
  assert.equal(canonical.length, noindex ? 0 : 1, `${route}: canonical count`);
  if (!noindex) assert.equal(new URL(canonical[0].href).href, `${siteConfig.siteUrl}${route}`, route);
  assert.equal(meta.filter(tag => tag.property === "og:url").length, 1, `${route}: OG URL count`);
  assert.equal(new URL(meta.find(tag => tag.property === "og:url").content).href, `${siteConfig.siteUrl}${route}`, route);
  assert.match(meta.find(tag => tag.name === "robots").content, noindex ? /noindex/ : /\bindex\b/, route);
  const headings = [...html.matchAll(/<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/g)];
  assert.equal(headings.length, 1, `${route}: H1`);
  assert.ok(textContent(headings[0][1]), `${route}: descriptive H1`);
  const pageTitles = [...html.matchAll(/<title>([\s\S]*?)<\/title>/g)];
  assert.equal(pageTitles.length, 1, `${route}: single title`);
  const title = textContent(pageTitles[0][1]);
  assert.ok(title, `${route}: descriptive title`);
  const pageDescriptions = meta.filter(tag => tag.name === "description");
  assert.equal(pageDescriptions.length, 1, `${route}: single description`);
  const description = pageDescriptions[0].content?.trim();
  assert.ok(description, `${route}: description`);
  if (!noindex) {
    assert.ok(!titles.has(title), `${route}: duplicate title with ${titles.get(title)}`);
    assert.ok(!descriptions.has(description), `${route}: duplicate description with ${descriptions.get(description)}`);
    titles.set(title, route);
    descriptions.set(description, route);
  }
  assert.equal(meta.find(tag => tag.property === "og:title")?.content, title, `${route}: matching Open Graph title`);
  assert.equal(meta.find(tag => tag.name === "twitter:title")?.content, title, `${route}: matching Twitter title`);
  assert.ok(meta.find(tag => tag.name === "twitter:card"), `${route}: Twitter metadata`);
  assert.ok(html.includes(drive), `${route}: Drive loader`);
  assert.equal((html.match(/\["https:\/\/emrld\.ltd\/NTU5ODY5\.js\?t=559869",/g) || []).length, 1, `${route}: single Drive loader registration`);
  assert.doesNotMatch(html, /consent-controls|consent-panel|tracking-preferences|pathandroam-consent-v1|pathandroam-consent-change/, `${route}: obsolete consent UI or storage`);
  const schemaTypes = new Map();
  for (const match of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    const data = JSON.parse(match[1]);
    for (const node of Array.isArray(data) ? data : [data]) {
      assert.ok(node["@type"], `${route}: structured data type`);
      assert.equal(node["@context"], "https://schema.org", `${route}: schema context`);
      schemaTypes.set(node["@type"], (schemaTypes.get(node["@type"]) || 0) + 1);
      if (node.url) assert.equal(new URL(node.url).origin, siteConfig.siteUrl, `${route}: schema origin`);
      if (node["@type"] === "Article") {
        assert.equal(entry?.contentType, "article", `${route}: Article matches the page`);
        assert.equal(node.headline, textContent(headings[0][1]), `${route}: Article headline matches H1`);
        assert.equal(node.description, entry.description, `${route}: Article description matches visible introduction`);
        assert.equal(node.url, `${siteConfig.siteUrl}${route}`, `${route}: Article URL`);
        assert.equal(node.mainEntityOfPage, node.url, `${route}: Article main entity`);
        assert.equal(node.datePublished, entry.publishedAt);
        assert.equal(node.dateModified, entry.updatedAt || entry.publishedAt);
        assert.equal(node.author["@id"], `${siteConfig.siteUrl}/authors/mara-vale#person`);
      }
      if (node["@type"] === "BreadcrumbList") {
        const breadcrumbHtml = html.match(/<nav\b[^>]*aria-label="Breadcrumb"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
        assert.ok(breadcrumbHtml, `${route}: visible breadcrumb navigation`);
        const labels = [...breadcrumbHtml.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(match => textContent(match[1]));
        assert.deepEqual(node.itemListElement.map(item => item.name), labels, `${route}: breadcrumb schema matches visible labels`);
        for (const [index, item] of node.itemListElement.entries()) {
          assert.equal(item.position, index + 1, `${route}: breadcrumb order`);
          assert.equal(new URL(item.item).origin, siteConfig.siteUrl, `${route}: breadcrumb origin`);
        }
      }
      if (node["@type"] === "Person") assert.equal(node.name, textContent(headings[0][1]), `${route}: author schema matches visible name`);
    }
  }
  assert.equal(schemaTypes.get("WebSite"), 1, `${route}: one WebSite`);
  assert.equal(schemaTypes.get("Organization"), 1, `${route}: one Organization`);
  assert.equal(schemaTypes.get("Article") || 0, entry?.contentType === "article" ? 1 : 0, `${route}: Article schema count`);
  if (entry) assert.equal(schemaTypes.get("BreadcrumbList"), 1, `${route}: one breadcrumb list`);
  const anchors = [...html.matchAll(/<a\b[^>]*>/g)].map(match => attributes(match[0]));
  const internalLinks = new Set();
  outgoing.set(route, internalLinks);
  renderedIds.set(route, new Set([...html.matchAll(/<[a-z][^>]*\bid="([^"]+)"[^>]*>/gi)].map(match => decode(match[1]))));
  for (const anchor of anchors) {
    if (!anchor.href) continue;
    const target = new URL(anchor.href, `${siteConfig.siteUrl}${route}`);
    if (target.origin !== siteConfig.siteUrl || /\.[a-z0-9]+$/i.test(target.pathname)) continue;
    internalLinks.add(target.pathname);
    assert.ok(target.pathname === "/" || !target.pathname.endsWith("/"), `${route}: internal link redirects unnecessarily`);
    if (!routeSet.has(target.pathname)) {
      routes.push(target.pathname);
      routeSet.add(target.pathname);
    }
    if (target.hash) fragments.push({ source: route, route: target.pathname, id: decodeURIComponent(target.hash.slice(1)) });
  }
  for (const affiliate of entry?.affiliateLinks || []) {
    const buttons = anchors.filter(anchor => anchor["data-affiliate-key"] === affiliate.key);
    assert.ok(buttons.length, `${route}: missing affiliate ${affiliate.key}`);
    for (const button of buttons) {
      assert.equal(button.href, affiliate.url, `${route}: affiliate URL changed`);
      assert.equal(button.rel, "sponsored nofollow noopener", route);
      assert.equal(button.target, "_blank", route);
      assert.equal(button["data-affiliate-provider"], affiliate.provider, `${route}: provider attribution`);
      assert.equal(button["data-affiliate-context"], affiliate.context, `${route}: service attribution`);
      assert.ok(button["data-affiliate-placement"], `${route}: placement attribution`);
      assert.match(button["data-affiliate-position"], /^[1-9]\d*$/, `${route}: position attribution`);
    }
  }
  const mainHtml = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] || "";
  const firstAffiliate = mainHtml.search(/<(?:a|section)\b[^>]*\bdata-affiliate-(?:key|widget-key)=/);
  if (entry?.affiliateDisclosure && firstAffiliate >= 0) {
    assert.match(mainHtml.slice(0, firstAffiliate), /class="affiliate-disclosure\b/, `${route}: disclosure precedes affiliate placement`);
  }
  const widgets = [...mainHtml.matchAll(/<section\b[^>]*\bdata-affiliate-widget-key=[^>]+>/g)]
    .map(match => attributes(match[0]));
  const flight = widgets.length ? [...html.matchAll(/<script[^>]*>self\.__next_f\.push\((\[[^\r\n]*?\])\)<\/script>/g)]
    .map(([, payload]) => JSON.parse(payload)[1]).join("") : "";
  for (const widget of entry?.affiliateWidgets || []) {
    const instances = widgets.filter(item => item["data-affiliate-widget-key"] === widget.key);
    assert.equal(instances.length, 1, `${route}: one widget for ${widget.key}`);
    const [instance] = instances;
    assert.equal(instance["data-affiliate-widget"], "true", route);
    assert.equal(instance["data-affiliate-provider"], widget.provider, route);
    assert.equal(instance["data-affiliate-context"], widget.context, route);
    assert.equal(instance["data-affiliate-placement"], "article_inline", route);
    assert.match(instance["data-affiliate-position"], /^[1-9]\d*$/, route);
    assert.ok(flight.includes(JSON.stringify(widget.scriptSrc)), `${route}: exact widget script configuration`);
  }
  const sticky = anchors.filter(anchor => anchor["data-affiliate-placement"] === "article_mobile_sticky");
  assert.equal(sticky.length, entry?.stickyAffiliate ? 1 : 0, `${route}: explicitly enabled sticky placement`);
  if (sticky.length) assert.equal(sticky[0]["data-affiliate-key"], entry.primaryAffiliateKeys[0], route);
  for (const match of html.matchAll(/<img\b[^>]*>/g)) {
    const image = attributes(match[0]);
    assert.ok(image.alt, `${route}: image alt`);
    assert.ok(!image.src.includes("/_next/image"), `${route}: image transformations`);
  }
}
for (const fragment of fragments) assert.ok(renderedIds.get(fragment.route)?.has(fragment.id), `${fragment.source}: missing target ${fragment.route}#${fragment.id}`);

const reachable = new Set(["/"]);
for (const route of reachable) {
  for (const target of outgoing.get(route) || []) {
    if (!noindexRoutes.has(target)) reachable.add(target);
  }
}
for (const entry of entries.filter(entry => !entry.noindex)) {
  const route = getContentRoute(entry);
  assert.ok(reachable.has(route), `${route}: reachable from the homepage via crawlable links`);
  const parent = route.slice(0, route.lastIndexOf("/")) || "/";
  assert.ok(outgoing.get(parent)?.has(route), `${route}: linked from its parent destination`);
}

for (const route of ["/missing-country", "/ireland/missing-city", "/ireland/limerick/missing-article", ...(!siteConfig.contactEmail ? ["/contact"] : [])]) {
  const response = await fetch(new URL(route, base));
  assert.equal(response.status, 404, route);
  assert.match(await response.text(), /noindex/, route);
}
for (const route of (await getAllContent()).filter(entry => entry.draft).map(getContentRoute)) {
  assert.equal((await fetch(new URL(route, base))).status, 404, route);
}
const robots = await (await fetch(new URL("/robots.txt", base))).text();
if (indexableDeployment) {
  assert.match(robots, /Allow: \//);
  assert.ok(!robots.includes("Disallow: /"));
  assert.ok(robots.includes(`${siteConfig.siteUrl}/sitemap.xml`));
} else {
  assert.match(robots, /Disallow: \//);
  assert.ok(!robots.includes("Sitemap:"));
}
const xml = await (await fetch(new URL("/sitemap.xml", base))).text();
assert.match(xml, /<urlset\s+xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/);
assert.equal((xml.match(/<loc>/g) || []).length, sitemap.length, "sitemap count matches indexable routes");
for (const entry of sitemap) assert.ok(xml.includes(`<loc>${entry.url}</loc>`), entry.url);
const trailing = await fetch(new URL("/ireland/?test=1", base), { redirect: "manual" });
assert.equal(trailing.status, 308);
assert.equal(new URL(trailing.headers.get("location"), base).pathname, "/ireland");
assert.equal(new URL(trailing.headers.get("location"), base).search, "?test=1");
for (const route of ["/", "/ireland", "/ireland/"]) {
  const response = await new Promise((resolve, reject) => {
    const get = base.startsWith("https:") ? httpsGet : httpGet;
    get(new URL(`${route}?test=1`, base), { headers: { host: new URL(siteConfig.siteUrl).hostname.replace(/^www\./, "") } }, response => {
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
console.log(`Production HTTP audit passed (${routes.length} pages; unique metadata, internal links/fragments, visible schema, affiliates, consent cleanup, images, redirects and 404s).`);
