import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { deduplicate, metadata, readCatalog, validate } from "./catalog.mjs";

// Run from repository root with the pre-expansion commit available.
const baseline = "4ba3502129f18227572e93dda7892c1f87191882";
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 8e6 });
const tree = git("ls-tree", "-r", "--name-only", baseline, "data/affiliate-catalog/products");
const previous = tree.trim().split("\n").flatMap(path => JSON.parse(git("show", baseline + ":" + path)));
const all = await readCatalog();
const meta = await metadata();
validate(all, meta);
const current = new Map(all.map(item => [item.affiliateKey, item]));
assert.equal(current.size, all.length);
for (const item of previous) assert.deepEqual(current.get(item.affiliateKey), item, item.affiliateKey);
const additions = all.filter(item => item.relevantPublications.includes("exp3"));
const urls = new Set(previous.flatMap(item => [item.affiliateUrl, ...item.approvedAlternates || []]).filter(Boolean));
const ids = new Set(previous.filter(x => x.productId).map(x => x.provider + ":" + x.productId));
const originals = new Set(previous.map(x => x.originalUrl).filter(Boolean));
assert.equal(urls.size, 1137);
let approved = 0;
for (const item of additions) {
  assert.equal(meta.programs[item.provider].account, "api-confirmed-available");
  const url = new URL(item.originalUrl);
  assert(!url.search && !url.hash && !url.username && !url.password);
  assert(!originals.has(item.originalUrl), item.affiliateKey);
  originals.add(item.originalUrl);
  if (item.productId) {
    const id = item.provider + ":" + item.productId;
    assert(!ids.has(id), id);
    ids.add(id);
  }
  if (item.status !== "GENERATED") {
    assert.equal(item.affiliateUrl, null);
    continue;
  }
  assert.equal(item.generationResult, "api-success");
  assert(!urls.has(item.affiliateUrl), item.affiliateKey);
  urls.add(item.affiliateUrl);
  approved++;
}
assert.equal(deduplicate(structuredClone(all), additions).added, 0);
console.log({ preserved: previous.length, added: additions.length, approved, uniqueUrls: urls.size });
