import { globSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { affiliateRegistry } from "../../data/affiliates.js";

const content = fileURLToPath(new URL("../../content/articles/", import.meta.url));
const repo = fileURLToPath(new URL("../../", import.meta.url));
const legacy = {
  "cliffs-of-moher-tour-from-limerick-klook": {
    productName: "Cliffs of Moher coach tour from Limerick", productId: "123191",
    originalUrl: "https://www.klook.com/en-GB/activity/123191-cliffs-of-moher-tour-from-limerick/",
    category: "day-trip", origin: "Limerick", destination: "Cliffs of Moher",
    relevantPublications: ["limerick-day-trips"],
  },
  "limerick-cliffs-private-transfer-gettransfer": {
    productName: "Private transport from Limerick to the Cliffs", category: "private-transfer",
    origin: "Limerick", destination: "Cliffs of Moher", productType: "search",
    relevantPublications: ["limerick-day-trips"], notes: "Confirm waiting and return terms in the quote.",
  },
  "ring-of-kerry-from-limerick-klook": {
    productName: "Ring of Kerry coach tour from Limerick", productId: "149006",
    originalUrl: "https://www.klook.com/en-GB/activity/149006-ring-of-kerry-tour-from-limerick/",
    category: "day-trip", origin: "Limerick", destination: "Ring of Kerry",
    relevantPublications: ["limerick-day-trips"],
  },
  "bunratty-castle-folk-park-ticket-klook": {
    productName: "Bunratty Castle & Folk Park general admission", productId: "141209",
    originalUrl: "https://www.klook.com/activity/141209-bunratty-castle-and-folk-park-ticket/",
    category: "attraction-ticket", destination: "Bunratty Castle & Folk Park", city: "Bunratty",
    relevantPublications: ["limerick-day-trips"],
  },
  "adare-gettransfer-private": {
    productName: "GetTransfer private transport option for Adare", category: "private-transfer",
    origin: "Limerick", destination: "Adare", productType: "search",
    relevantPublications: ["limerick-day-trips"], notes: "Adare and any return are subject to an agreed quote.",
  },
  "adare-kkday-private-day-trip": {
    productName: "Custom private day trip through KKday", category: "day-trip", destination: "Adare",
    relevantPublications: ["limerick-day-trips"], notes: "Confirm Adare and the departure with the provider before booking.",
  },
  "adare-dunraven-arms": { productName: "Dunraven Arms Hotel", category: "hotel", city: "Adare" },
  "adare-country-house": { productName: "Adare Country House", category: "guesthouse", city: "Adare" },
  "adare-abbeyvilla": { productName: "Abbeyvilla Guesthouse Room Only", category: "guesthouse", city: "Adare" },
  "adare-fitzgeralds-woodlands": { productName: "Fitzgerald's Woodlands House Hotel", category: "hotel", city: "Adare" },
  "limerick-strand-klook": {
    productName: "Limerick Strand Hotel", category: "hotel", relevantPublications: ["limerick-stays"],
  },
  "airalo-ireland": {
    productName: "Airalo Ireland eSIM", category: "esim", city: null, destination: "Ireland", productType: "destination",
    originalUrl: "https://www.airalo.com/ireland-esim",
  },
  "shannon-limerick-kiwitaxi": { origin: "Shannon Airport", destination: "Limerick", category: "airport-transfer" },
  "shannon-airport-to-limerick-kiwitaxi": { origin: "Shannon Airport", destination: "Limerick", category: "airport-transfer" },
};

export async function legacyRecords({ excludeKeys = new Set() } = {}) {
  const groups = new Map();
  function add(entry, path, route, country, city, title, widget = false) {
    const { key, url, scriptSrc } = entry;
    if (excludeKeys.has(key)) return;
    const provider = affiliateRegistry[entry.provider]?.provider || entry.provider;
    const selected = legacy[key] || {};
    const record = groups.get(key) || {
      affiliateKey: key, productId: null, provider, productName: title || entry.label, country, city,
      origin: null, destination: selected.city || city, originalUrl: null, subId: null,
      category: entry.context || "travel-service", productType: widget ? "widget" : "product",
      affiliateUrl: url ?? null, status: "EXISTING", generatedAt: null, source: path, researchedAt: null,
      relevantPublications: [], priority: selected.relevantPublications?.length ? "primary" : "future", notes: null,
      placements: [], ...selected,
    };
    if (record.provider !== provider) throw new Error("An existing key refers to different providers");
    record.placements.push({ route, path, ...entry });
    if (url && url !== record.affiliateUrl) {
      record.approvedAlternates = [...new Set([...(record.approvedAlternates || []), url])];
    }
    if (widget && !scriptSrc) throw new Error("Missing existing widget source");
    groups.set(key, record);
  }
  for (const file of globSync("**/*.md", { cwd: content }).sort()) {
    const path = relative(repo, join(content, file)).split(sep).join("/");
    const route = "/" + file.split(sep).join("/").replace(/\.md$/, "");
    const { data } = matter(await readFile(join(content, file), "utf8"));
    for (const entry of data.affiliateLinks || []) {
      add(entry, path, route, data.country, data.city, data.bookingOptions?.[entry.key]?.title);
    }
    for (const entry of data.affiliateWidgets || []) add(entry, path, route, data.country, data.city, null, true);
  }
  for (const registry of Object.values(affiliateRegistry)) {
    if (registry.url) add({ ...registry, provider: registry.key }, "data/affiliates.js", null, "Global", null);
  }
  return [...groups.values()];
}

export async function verifyLegacy(records) {
  const index = new Map(records.filter(item => ["EXISTING", "GENERATED"].includes(item.status))
    .map(item => [item.affiliateKey, item]));
  for (const record of await legacyRecords()) {
    const catalog = index.get(record.affiliateKey);
    const urls = new Set([catalog?.affiliateUrl, ...(catalog?.approvedAlternates || [])]);
    const placements = new Set(catalog?.placements?.map(place => JSON.stringify(place)));
    if (!catalog || record.provider !== catalog.provider || record.productType === "widget" && catalog.productType !== "widget" ||
        record.placements.some(place => !placements.has(JSON.stringify(place)) || (place.url && !urls.has(place.url)))) {
      throw new Error("Editorial affiliate placement differs from the approved catalog: " + record.affiliateKey);
    }
  }
}
