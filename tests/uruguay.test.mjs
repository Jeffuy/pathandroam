import assert from "node:assert/strict";
import { test } from "node:test";
import { getAllContent, getContentRoute } from "../lib/content.js";
import { readCatalog } from "../scripts/affiliates/catalog.mjs";
import { getEditorialImage } from "../data/editorial-images.js";

const entries = (await getAllContent()).filter(page => page.country === "Uruguay");
const routes = new Set(entries.map(getContentRoute));

test("Uruguay hubs lead to ten distinct guides with credited photography", () => {
  assert.equal(routes.size, 14);
  assert.equal(new Set(entries.map(x => x.heroImage)).size, 14);
  assert.equal(entries.filter(x => x.contentType === "article").length, 10);
  for (const page of entries) {
    const route = getContentRoute(page);
    assert.ok(!page.draft && !page.noindex, route);
    assert.ok(getEditorialImage(page.heroImage)?.credit?.licenseUrl, route);
    if (route === "/uruguay") continue;
    const parent = route.slice(0, route.lastIndexOf("/"));
    assert.ok(entries.find(x => getContentRoute(x) === parent)?.relatedRoutes.includes(route), route);
    assert.ok(page.relatedRoutes.includes(parent), route);
  }
});

test("Uruguay commercial recommendations retain route-specific approved offers", async () => {
  const offers = [...await readCatalog(undefined, { country: "Uruguay" }),
    ...await readCatalog(undefined, { country: "Argentina", city: "Buenos Aires" })];
  const seen = new Set();
  for (const guide of entries.filter(x => x.contentType === "article")) {
    const route = getContentRoute(guide);
    assert.ok(guide.stickyAffiliate && guide.affiliateDisclosure, route);
    assert.ok(guide.primaryAffiliateKeys.length > 0, route);
    for (const link of guide.affiliateLinks) {
      const offer = offers.find(x => x.affiliateKey === link.key);
      assert.equal(offer.status, "GENERATED");
      assert.equal(offer.affiliateUrl, link.url);
      assert.ok(offer.placements.some(p => p.route === route && p.url === link.url));
      assert.ok(offer.relevantPublications.includes("uy-" + guide.slug));
      if (guide.slug.includes("airport")) {
        assert.equal(offer.origin, "Montevideo Airport");
        assert.equal(offer.destination, guide.city);
      }
      if (guide.slug.endsWith("from-buenos-aires")) assert.equal(offer.origin, "Buenos Aires");
      seen.add(link.url);
    }
  }
  assert.equal(seen.size, 14);
});
