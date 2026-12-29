import assert from "node:assert/strict";
import { test } from "node:test";
import { getAllContent, getContentRoute } from "../lib/content.js";
import { readCatalog } from "../scripts/affiliates/catalog.mjs";
import { getEditorialImage } from "../data/editorial-images.js";

const entries = (await getAllContent()).filter(page => page.country === "Argentina");
const routes = new Set(entries.map(getContentRoute));

test("Argentina hubs lead to ten distinct guides with credited photography", () => {
  assert.equal(routes.size, 13);
  assert.equal(new Set(entries.map(x => x.heroImage)).size, 13);
  assert.equal(entries.filter(x => x.contentType === "article").length, 10);
  for (const page of entries) {
    const route = getContentRoute(page);
    assert.ok(!page.draft && !page.noindex, route);
    assert.ok(getEditorialImage(page.heroImage)?.credit?.licenseUrl, route);
    if (route === "/argentina") continue;
    const parent = route.slice(0, route.lastIndexOf("/"));
    assert.ok(entries.find(x => getContentRoute(x) === parent)?.relatedRoutes.includes(route), route);
    assert.ok(page.relatedRoutes.includes(parent), route);
  }
});

test("Argentina offers match approved URLs and retain their route placements", async () => {
  const offers = await readCatalog(undefined, { country: "Argentina" });
  const seen = new Set();
  for (const guide of entries.filter(x => x.contentType === "article")) {
    const route = getContentRoute(guide);
    if (guide.slug === "tren-a-las-nubes-from-salta") {
      assert.equal(guide.commercialIntent, "informational");
      assert.equal(guide.affiliateLinks.length, 0);
      continue;
    }
    assert.ok(guide.stickyAffiliate && guide.affiliateDisclosure, route);
    assert.ok(guide.primaryAffiliateKeys.length > 0, route);
    for (const link of guide.affiliateLinks) {
      const offer = offers.find(x => x.affiliateKey === link.key);
      assert.equal(offer.affiliateUrl, link.url);
      assert.equal(offer.provider.toLowerCase(), link.provider);
      assert.ok(offer.placements.some(p => p.route === route && p.url === link.url));
      assert.ok(offer.relevantPublications.includes(route));
      seen.add(link.key);
    }
  }
  assert.equal(seen.size, 8);
});
