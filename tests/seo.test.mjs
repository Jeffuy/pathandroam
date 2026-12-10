import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { siteConfig } from "../lib/site-config.js";
import { createPageMetadata, getRobotsMetadata, isSiteIndexable } from "../lib/seo.js";
import { getAllContent, getContentMetadata, getContentRoute, renderMarkdown, resolveContentReference, splitArticleOpening } from "../lib/content.js";
import sitemap from "../app/sitemap.js";
import robots from "../app/robots.js";
import { articleStructuredData } from "../lib/structured-data.js";
import { getAuthor } from "../data/authors.js";

test("published metadata, robots and sitemap use the production origin by default", async () => {
  assert.equal(siteConfig.siteUrl, "https://www.pathandroam.com");
  assert.equal(getRobotsMetadata().index, true);
  assert.equal(getRobotsMetadata().follow, true);
  assert.deepEqual(getRobotsMetadata({ noindex: true }).index, false);
  assert.equal(getRobotsMetadata({ noindex: true }).follow, true);
  assert.equal(getRobotsMetadata({ draft: true }).follow, false);
  assert.equal(createPageMetadata({ title: "Private", pathname: "/private", noindex: true }).alternates, undefined);
  const homepage = createPageMetadata({ title: "Limerick & Ireland Travel Planning", pathname: "/" });
  assert.deepEqual(homepage.title, { absolute: homepage.openGraph.title });
  assert.equal(homepage.twitter.title, homepage.title.absolute);
  assert.equal(createPageMetadata({ title: "Limerick", pathname: "/ireland/limerick" }).title, "Limerick");
  const entries = await getAllContent();
  const urls = (await sitemap()).map(entry => entry.url);
  assert.equal(new Set(urls).size, urls.length);
  for (const entry of entries.filter(entry => !entry.draft && !entry.noindex)) {
    const metadata = getContentMetadata(entry);
    const expected = `${siteConfig.siteUrl}${getContentRoute(entry)}`;
    assert.equal(metadata.alternates.canonical, expected);
    assert.equal(metadata.openGraph.url, expected);
    assert.ok(metadata.twitter.title);
    assert.ok(urls.includes(expected));
    const structured = articleStructuredData({ article: entry, author: getAuthor(entry.author), pathname: getContentRoute(entry) });
    assert.equal(structured.author["@id"], `${siteConfig.siteUrl}/authors/mara-vale#person`);
    assert.equal(structured.publisher["@id"], `${siteConfig.siteUrl}/#organization`);
  }
  assert.ok(robots().rules.some(rule => rule.userAgent === "*" && rule.allow === "/"));
  assert.equal(robots().sitemap, `${siteConfig.siteUrl}/sitemap.xml`);
});

test("preview, development and explicitly disabled staging never become indexable", () => {
  assert.equal(isSiteIndexable({}), true);
  assert.equal(isSiteIndexable({ NODE_ENV: "production", VERCEL_ENV: "production" }), true);
  assert.equal(isSiteIndexable({ NODE_ENV: "development" }), false);
  assert.equal(isSiteIndexable({ VERCEL_ENV: "preview" }), false);
  assert.equal(isSiteIndexable({ VERCEL_ENV: "development" }), false);
  assert.equal(isSiteIndexable({ VERCEL_ENV: "production", SITE_NOINDEX: "true" }), false);

  const script = `
    const assert = (await import('node:assert/strict')).default;
    const seo = await import(${JSON.stringify(new URL("../lib/seo.js", import.meta.url).href)});
    const {default: robots} = await import(${JSON.stringify(new URL("../app/robots.js", import.meta.url).href)});
    const {default: sitemap} = await import(${JSON.stringify(new URL("../app/sitemap.js", import.meta.url).href)});
    const {default: config} = await import(${JSON.stringify(new URL("../next.config.mjs", import.meta.url).href)});
    for (const environment of [{NODE_ENV:'production', VERCEL_ENV:'preview'}, {NODE_ENV:'development'}, {NODE_ENV:'production', SITE_NOINDEX:'true'}]) {
      for (const key of ['NODE_ENV','VERCEL_ENV','SITE_NOINDEX']) delete process.env[key];
      Object.assign(process.env, environment);
      const metadata = seo.createPageMetadata({title:'Preview',description:'Private preview',pathname:'/ireland'});
      assert.equal(metadata.robots.index, false);
      assert.equal(metadata.robots.googleBot.index, false);
      assert.equal(metadata.alternates, undefined);
      assert.equal(metadata.openGraph.url, 'https://www.pathandroam.com/ireland');
      assert.deepEqual(await sitemap(), []);
      assert.equal(robots().sitemap, undefined);
      assert.ok(robots().rules.some(rule=>rule.userAgent==='*' && rule.disallow==='/'));
      assert.ok((await config.headers()).some(rule=>rule.source==='/:path*' && rule.headers.some(header=>header.key==='X-Robots-Tag' && header.value.includes('noindex'))));
    }
    for (const key of ['NODE_ENV','VERCEL_ENV','SITE_NOINDEX']) delete process.env[key];
    process.env.NODE_ENV='production';
    process.env.VERCEL_ENV='production';
    assert.equal(seo.getRobotsMetadata().index, true);
    assert.ok((await sitemap()).length > 0);
    assert.ok(!(await config.headers()).some(rule=>rule.headers.some(header=>header.key==='X-Robots-Tag')));
  `;
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", script], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
});

test("drafts are excluded from routes and destinations need indexable articles", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "pathandroam-seo-"));
  try {
    await mkdir(path.join(directory, "content/countries"), { recursive: true });
    for (const [slug, flags] of [["published", "draft: false"], ["private", "draft: false\nnoindex: true"], ["draft", "draft: true"], ["unfinished", ""]]) {
      await writeFile(path.join(directory, `content/countries/${slug}.md`), `---\ntitle: ${slug}\nslug: ${slug}\ncontentType: country\n${flags}\n---\n## Guide\nText`);
    }
    await mkdir(path.join(directory, "content/cities/published"), { recursive: true });
    for (const [city, status] of [["visible", "draft: false"], ["empty", "draft: true"], ["hidden", "draft: false\nnoindex: true"]]) {
      await writeFile(path.join(directory, `content/cities/published/${city}.md`), `---\ntitle: ${city}\nslug: ${city}\ncity: ${city}\ncontentType: city\ndraft: false\n---\nCity guide`);
      const articles = path.join(directory, "content/articles/published", city);
      await mkdir(articles, { recursive: true });
      await writeFile(path.join(articles, "day.md"), `---\ntitle: A day in ${city}\nslug: day\ncontentType: article\n${status}\n---\nArticle`);
    }
    const script = `
      const assert = (await import('node:assert/strict')).default;
      const content = await import(${JSON.stringify(new URL("../lib/content.js", import.meta.url).href)});
      const {default: sitemap} = await import(${JSON.stringify(new URL("../app/sitemap.js", import.meta.url).href)});
      assert.deepEqual((await content.getCountryParams()).map(p=>p.country).sort(), ['private','published']);
      assert.equal((await content.getCountry('published')).noindex, false);
      assert.equal(content.getContentMetadata(await content.getCountry('draft')).alternates, undefined);
      assert.equal(await content.getCountry('missing'), null);
      assert.equal(await content.getCountry('../private'), null);
      const destinations = await content.getPublicDestinations();
      assert.deepEqual(destinations.countries.map(entry => entry.slug), ['published']);
      assert.deepEqual(destinations.cities.map(entry => entry.slug), ['visible']);
      assert.deepEqual((await content.getArticleParams()).map(entry => entry.city).sort(), ['hidden', 'visible']);
      const urls = (await sitemap()).map(e=>new URL(e.url).pathname);
      assert.ok(urls.includes('/published'));
      for (const slug of ['draft','unfinished','private']) assert.ok(!urls.includes('/'+slug));
    `;
    const result = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: directory, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
  } finally {
    assert.ok(path.resolve(directory).startsWith(`${path.resolve(tmpdir())}${path.sep}pathandroam-seo-`));
    await rm(directory, { recursive: true, force: true });
  }
});

test("the article opening moves intact and keeps media, shortcodes and anchors in the body", () => {
  const markdown = "Take the **bus** to [Limerick](/ireland/limerick).\n\n## Return journey\n\n{{affiliate-link:transfer}}";
  const rendered = renderMarkdown(markdown).html;
  const { lead, body } = splitArticleOpening(rendered);
  assert.match(lead, /<strong>bus<\/strong>/);
  assert.match(body, /id="return-journey"/);
  assert.match(body, /\{\{affiliate-link:transfer\}\}/);
  assert.equal(lead + body, rendered);

  for (const opening of ["{{affiliate-widget:transfer}}", "![Station](/images/station.webp)", "## Instructions"]) {
    const original = renderMarkdown(opening + "\n\nContinue by bus.").html;
    assert.deepEqual(splitArticleOpening(original), { lead: null, body: original });
  }
});

test("full article paths and legacy references resolve with repeated slugs across destinations", () => {
  const articles = [
    { countrySlug: "italy", citySlug: "rome" },
    { countrySlug: "ireland", citySlug: "galway" },
    { countrySlug: "ireland", citySlug: "limerick" },
  ].map(location => ({ ...location, contentType: "article", slug: "one-day-itinerary" }));
  const [rome, galway, limerick] = articles;
  const byRoute = new Map(articles.map(entry => [getContentRoute(entry), entry]));
  assert.equal(byRoute.size, articles.length);
  assert.equal(resolveContentReference(byRoute, galway, "one-day-itinerary"), galway);
  assert.equal(resolveContentReference(byRoute, limerick, "one-day-itinerary"), limerick);
  assert.equal(resolveContentReference(byRoute, galway, "/italy/rome/one-day-itinerary"), rome);
  assert.equal(resolveContentReference(byRoute, rome, "/ireland/limerick/one-day-itinerary"), limerick);
  assert.equal(resolveContentReference(byRoute, { countrySlug: "ireland", citySlug: "dublin" }, "one-day-itinerary"), undefined);
});

test("homepage metadata and the root Drive loader have a single owner", async () => {
  const home = await readFile(new URL("../app/page.js", import.meta.url), "utf8");
  const layout = await readFile(new URL("../app/layout.js", import.meta.url), "utf8");
  assert.ok(home.includes("export const metadata = createPageMetadata("));
  assert.ok(!home.includes('rel="canonical"'));
  assert.ok(!home.includes('property="og:url"'));
  assert.equal((layout.match(/id="travelpayouts-drive"/g) || []).length, 1);
  assert.ok(layout.includes('src="https://emrld.ltd/NTU5ODY5.js?t=559869"'));
  const loader = layout.match(/<Script\s+id="travelpayouts-drive"[\s\S]*?\/>/)[0];
  assert.ok(loader.includes('strategy="beforeInteractive"'));
  assert.ok(loader.includes('data-cmp-ab="2"'));
  assert.ok(layout.indexOf('id="google-consent-defaults"') < layout.indexOf('id="travelpayouts-drive"'));
  for (const route of ["[country]", "[country]/[city]", "[country]/[city]/[article]"]) {
    const source = await readFile(new URL(`../app/${route}/page.js`, import.meta.url), "utf8");
    assert.ok(source.includes("export const dynamicParams = false;"));
    assert.ok(source.includes("entry.draft) notFound()"));
  }
});
