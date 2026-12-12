import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import matter from "gray-matter";
import { getAllContent, getContentRoute, renderMarkdown } from "../lib/content.js";
import { getEditorialImage } from "../data/editorial-images.js";

const base = process.argv[2];
assert.ok(base && !base.startsWith("-") && !base.includes(":"), "Pass the Git revision before the edit");
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const current = (file) => readFile(file, "utf8").then(text => text.replaceAll("\r\n", "\n"));
const original = (file) => git("show", `${base}:${file}`).replaceAll("\r\n", "\n");
const protectedFields = new Set([
  "slug", "draft", "noindex", "contentType", "country", "city", "title", "seoTitle",
  "description", "seoDescription", "author", "publishedAt", "heroImage", "heroAlt", "sources",
]);
const editableMetadata = new Map();
for (const option of process.argv.slice(3)) {
  const match = option.match(/^--allow-metadata=(\/[\w/-]+):((?:title|seoTitle|description|seoDescription)(?:,(?:title|seoTitle|description|seoDescription))*)$/);
  assert.ok(match, "Use --allow-metadata=/explicit/route:title,description for approved changes");
  editableMetadata.set(match[1], new Set(match[2].split(",")));
}
const affiliateFields = new Set([
  "affiliateLinks", "affiliateWidgets", "affiliateKeys", "primaryAffiliateKeys", "affiliateDisclosure",
]);

function rawAffiliateFields(source) {
  const frontmatter = source.split(/^---\s*$/m)[1];
  return [...frontmatter.matchAll(/^([\w]+):[^\n]*(?:\n[ \t]+[^\n]*)*/gm)]
    .filter(match => affiliateFields.has(match[1])).map(match => match[0]);
}

const inventory = new Map((await getAllContent()).map(entry => [
  "content/" + entry.sourcePath.replaceAll("\\", "/"), getContentRoute(entry),
]));
const markdown = git("ls-tree", "-r", "--name-only", base, "--", "content").trim().split("\n");
let routes = 0;
let links = 0;
let widgets = 0;
let images = 0;
for (const file of markdown.filter(file => file.endsWith(".md"))) {
  const before = original(file);
  const old = matter(before);
  if (old.data.draft !== false) continue;
  const after = await current(file);
  const next = matter(after);
  const route = "/" + file.split("/").slice(2).join("/").slice(0, -3);
  assert.equal(inventory.get(file), route);
  routes++;

  for (const field of protectedFields) {
    if (!editableMetadata.get(route)?.has(field)) assert.deepEqual(next.data[field], old.data[field], `${route}: ${field}`);
  }
  editableMetadata.delete(route);
  assert.deepEqual(rawAffiliateFields(after), rawAffiliateFields(before), `${route}: exact affiliate frontmatter`);
  const shortcode = /\{\{affiliate-(?:link|widget):[^}\n]+\}\}/g;
  assert.deepEqual(next.content.match(shortcode), old.content.match(shortcode), `${route}: affiliate shortcodes and order`);
  const imageTags = (entry) => renderMarkdown(entry.content).html.match(/<img\b[^>]+>/g) || [];
  assert.deepEqual(imageTags(next), imageTags(old), `${route}: inline images and alt text`);
  images += imageTags(old).length + Number(Boolean(old.data.heroImage));
  links += old.data.affiliateLinks?.length || 0;
  widgets += old.data.affiliateWidgets?.length || 0;
}

assert.equal(editableMetadata.size, 0, "Approved metadata exceptions name published baseline routes");
for (const file of ["data/affiliates.js", "components/affiliate/AffiliateLink.js", "components/affiliate/AffiliateWidget.js"]) {
  assert.equal(await current(file), original(file), `${file}: exact existing configuration or attributes`);
}
const baselineImageSource = original("data/editorial-images.js");
const { getEditorialImage: getBaselineImage } = await import(
  "data:text/javascript;base64," + Buffer.from(baselineImageSource).toString("base64")
);
for (const [, path] of baselineImageSource.matchAll(/^  "(\/images\/[^"]+)": \{/gm)) {
  assert.deepEqual(getEditorialImage(path), getBaselineImage(path), path + ": preserve credits and captions");
}
const layout = "app/layout.js";
const loader = /<Script\s+id="travelpayouts-drive"[\s\S]*?\/>/;
assert.ok(original(layout).match(loader), "Drive loader in baseline");
assert.equal((await current(layout)).match(loader)?.[0], original(layout).match(loader)[0], "Exact Travelpayouts Drive loader");
assert.equal(git("diff", "--name-only", base, "--diff-filter=MDT", "--", "public/images").trim(), "", "Existing assets match baseline");
console.log(`Editorial inventory verified (${routes} routes, ${images} image references, ${links} affiliate URLs, ${widgets} widgets, exact Drive loader).`);
