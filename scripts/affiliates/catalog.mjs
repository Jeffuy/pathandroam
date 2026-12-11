import { createHash, randomUUID } from "node:crypto";
import { mkdir, open, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

export const root = fileURLToPath(new URL("../../data/affiliate-catalog/", import.meta.url));
export const work = fileURLToPath(new URL("../../.tmp-affiliate-catalog/", import.meta.url));
export const statuses = new Set([
  "EXISTING", "GENERATED", "PENDING_APPROVAL", "PENDING_GENERATION",
  "UNSUPPORTED", "FAILED", "UNAVAILABLE", "DUPLICATE",
]);
const types = new Set(["product", "destination", "search", "category", "widget"]);
const fields = new Set([
  "affiliateKey", "productId", "provider", "productName", "country", "city", "origin",
  "destination", "category", "subcategory", "productType", "variant", "originalUrl", "affiliateUrl",
  "subId", "status", "generatedAt", "source", "researchedAt", "relevantPublications", "priority",
  "notes", "duration", "experienceType", "features", "placements", "approvedAlternates",
  "attemptedAt", "generationResult", "duplicateOf", "legacyKeys",
]);

export function slug(value) {
  return String(value ?? "").normalize("NFKD").replace(/\p{Diacritic}/gu, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function secureUrl(value) {
  if (typeof value !== "string" || value !== value.trim() || /[\s\u0000-\u001f]/u.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

export function publicUrl(value, domains) {
  const url = secureUrl(value);
  if (!url || url.port || url.hash || /\.(?:tpx?\.lv|tp\.st)$/i.test(url.hostname)) return null;
  if (!domains?.some(domain => url.hostname === domain || url.hostname.endsWith("." + domain))) return null;
  const tracking = /^(?:aid|aff.*|ref(?:errer|erral)?|partner.*|sub[_-]?id|sid|marker|shmarker|trs|erid|campaign_id|promo_id|a_aid|cid|label|cmp|utm_.*|.*clid|token|key|.*secret.*)$/i;
  return [...url.searchParams.keys()].some(key => tracking.test(key)) ? null : url;
}

function identityUrl(value) {
  const url = new URL(value);
  url.hostname = url.hostname.replace(/^www\./, "");
  url.pathname = url.pathname.replace(/^\/[a-z]{2}(?:-[a-z]{2})?\/(?=(?:activity|tours|[a-z][a-z-]+-l\d+)\/)/i, "/")
    .replace(/\/$/, "") || "/";
  url.searchParams.sort();
  return url.href;
}

function identities(item) {
  const prefix = [slug(item.provider), slug(item.variant)].join("|");
  const keys = [];
  if (item.originalUrl) keys.push(prefix + "|url|" + identityUrl(item.originalUrl));
  if (item.productId) keys.push(prefix + "|id|" + item.productId.toLowerCase());
  return keys;
}

export function keyFor(item) {
  const input = identities(item).at(-1);
  const hash = createHash("sha256").update(input).digest("hex").slice(0, 20);
  return [slug(item.provider), slug(item.city || item.country), hash].filter(Boolean).join("-");
}

export const subIdFor = key => "pnr-" + slug(key);

export function readJson(path) {
  return readFile(path, "utf8").then(JSON.parse);
}

export async function writeAtomic(path, bytes) {
  await mkdir(dirname(path), { recursive: true });
  const temp = path + "." + randomUUID() + ".tmp";
  try {
    const file = await open(temp, "wx");
    try {
      await file.writeFile(bytes, "utf8");
      await file.sync();
    } finally {
      await file.close();
    }
    for (let attempt = 0; ; attempt++) {
      try {
        await rename(temp, path);
        break;
      } catch (error) {
        if (attempt === 7 || !["EACCES", "EBUSY", "EPERM"].includes(error.code)) throw error;
        await sleep(75 * (attempt + 1));
      }
    }
  } finally {
    await rm(temp, { force: true });
  }
}

export function writeJson(path, data) {
  return writeAtomic(path, JSON.stringify(data, null, 2) + "\n");
}

export async function metadata(path = root) {
  const [programs, publications] = await Promise.all(["programs", "publications"].map(name => readJson(join(path, name + ".json"))));
  return { programs, publications };
}

export function makeProduct(input, programs) {
  const rule = programs[input.provider];
  if (!rule || !publicUrl(input.originalUrl, rule.domains)) throw new Error("Unrecognized provider or unclean original URL");
  const product = {
    affiliateKey: null, productId: null, provider: null, productName: null, country: null,
    city: null, origin: null, destination: null, category: null, productType: "product",
    originalUrl: null, affiliateUrl: null, subId: null, status: "PENDING_GENERATION",
    generatedAt: null, source: null, researchedAt: null, relevantPublications: [],
    priority: "secondary", notes: null,
    ...input,
  };
  if (rule.api === "unsupported" || rule.api === "operator") {
    product.status = "UNSUPPORTED";
    product.notes ??= rule.api === "operator" ? "Direct operator reference." : "Travelpayouts excludes this brand from the Links API.";
  }
  product.affiliateKey = keyFor(product);
  product.subId = subIdFor(product.affiliateKey);
  return product;
}

export function deduplicate(existing, incoming) {
  const result = [...existing];
  const index = new Map(result.flatMap(item => identities(item).map(id => [id, item])));
  let added = 0;
  let reused = 0;
  for (const item of incoming) {
    const matches = new Set(identities(item).map(id => index.get(id)).filter(Boolean));
    if (matches.size > 1) throw new Error("Conflicting provider product IDs and URLs");
    const prior = [...matches][0];
    if (prior) {
      if (prior.origin && item.origin && slug(prior.origin) !== slug(item.origin)) {
        throw new Error("Matching identity with different origins. Verify the product and record a commercial variant if needed");
      }
      prior.relevantPublications = [...new Set([...prior.relevantPublications, ...item.relevantPublications])].sort();
      identities(item).forEach(id => index.set(id, prior));
      reused++;
    } else {
      result.push(item);
      identities(item).forEach(id => index.set(id, item));
      added++;
    }
  }
  return { result, added, reused };
}

export function validate(records, { programs, publications }) {
  const keys = new Map();
  const ids = new Set();
  const subIds = new Set();
  const knownPublications = new Set(publications.map(p => p.id));
  const required = [
    "affiliateKey", "productId", "provider", "productName", "country", "city", "origin",
    "destination", "category", "productType", "originalUrl", "affiliateUrl", "subId",
    "status", "generatedAt", "source", "relevantPublications", "priority", "notes",
  ];
  for (const item of records) {
    const key = item.affiliateKey;
    const valid = required.every(field => Object.hasOwn(item, field)) &&
      Object.keys(item).every(field => fields.has(field)) &&
      /^[a-z0-9-]+$/.test(key) && item.productName && item.country && item.category &&
      typeof item.productName === "string" && typeof item.country === "string" &&
      typeof item.category === "string" && Array.isArray(item.relevantPublications) &&
      item.relevantPublications.every(id => knownPublications.has(id)) &&
      ["primary", "secondary", "future"].includes(item.priority) &&
      statuses.has(item.status) && types.has(item.productType) && programs[item.provider];
    if (!valid) throw new Error("Invalid catalog record");
    if (item.status !== "EXISTING" && item.productType === "widget") throw new Error("Widget is an existing placement only");
    if (item.originalUrl && !publicUrl(item.originalUrl, programs[item.provider].domains)) throw new Error("Invalid original URL for " + key);
    if (item.status !== "EXISTING" && (!item.originalUrl || !secureUrl(item.source) || !/^\d{4}-\d{2}-\d{2}$/.test(item.researchedAt))) {
      throw new Error("Missing dated public evidence for " + key);
    }
    const usable = item.status === "GENERATED" || (item.status === "EXISTING" && item.productType !== "widget");
    if (usable ? !secureUrl(item.affiliateUrl) : item.affiliateUrl !== null) throw new Error("Inconsistent affiliate URL for " + key);
    if (item.status === "GENERATED") {
      if (item.affiliateUrl === item.originalUrl || !Number.isFinite(Date.parse(item.generatedAt)) ||
        !["api-success", "official-generator"].includes(item.generationResult)) {
        throw new Error("Missing generation evidence for " + key);
      }
    } else if (item.generatedAt !== null) {
      throw new Error("Generation date on an ungenerated product");
    }
    const identity = item.status === "DUPLICATE" ? [] : identities(item);
    if (keys.has(key) || identity.some(id => ids.has(id)) ||
        (item.subId && (subIds.has(item.subId) || !/^[a-z0-9-]{1,100}$/.test(item.subId)))) {
      throw new Error("Duplicate key, product, or SubID for " + key);
    }
    keys.set(key, item);
    identity.forEach(id => ids.add(id));
    if (item.subId) subIds.add(item.subId);
    if (item.status !== "EXISTING" && (item.subId !== subIdFor(key) || item.subId.length > 100)) {
      throw new Error("Invalid product SubID for " + key);
    }
  }
  for (const item of records) {
    if (item.status === "DUPLICATE" && (!keys.has(item.duplicateOf) || keys.get(item.duplicateOf).status === "DUPLICATE")) {
      throw new Error("Invalid duplicate reference");
    }
  }
}

export function segment(item) {
  return "products/" + slug(item.country) + "/" + (slug(item.city) || "_country") + ".json";
}

export async function readCatalog(path = root, criteria = {}) {
  if (criteria.provider || criteria.publication) {
    const index = await readJson(join(path, "index.json")).catch(error => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (index?.version === 1) {
      const selected = index.files.filter(entry =>
        (!criteria.country || slug(entry.country) === slug(criteria.country)) &&
        (!criteria.city || slug(entry.city) === slug(criteria.city)) &&
        (!criteria.provider || entry.providers.some(name => slug(name) === slug(criteria.provider))) &&
        (!criteria.publication || entry.publications.includes(criteria.publication)));
      return (await Promise.all(selected.map(entry => readJson(join(path, entry.file))))).flat();
    }
  }
  const productRoot = join(path, "products");
  let entries;
  try {
    entries = await readdir(productRoot, { recursive: true, withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
  const files = entries.filter(entry => entry.isFile() && entry.name.endsWith(".json")).map(entry => join(entry.parentPath, entry.name));
  const selected = files.filter(file =>
    (!criteria.country || basename(dirname(file)) === slug(criteria.country)) &&
    (!criteria.city || basename(file, ".json") === slug(criteria.city)));
  return (await Promise.all(selected.sort().map(readJson))).flat();
}

export async function saveSegments(path, records, affected = records) {
  const selected = new Set(affected.map(segment));
  const groups = Map.groupBy(records, segment);
  for (const name of selected) {
    await writeJson(join(path, name), (groups.get(name) || []).sort((a, b) => a.affiliateKey.localeCompare(b.affiliateKey)));
  }
}

export function filter(records, criteria) {
  return records.filter(item =>
    (!criteria.provider || slug(item.provider) === slug(criteria.provider)) &&
    (!criteria.category || slug(item.category) === slug(criteria.category)) &&
    (!criteria.status || item.status === criteria.status.toUpperCase()) &&
    (!criteria.publication || item.relevantPublications.includes(criteria.publication)) &&
    (!criteria.query || [item.productName, item.origin, item.destination, item.city, item.provider, item.notes]
      .some(value => slug(value).includes(slug(criteria.query)))));
}

const count = (rows, key) => Object.fromEntries([...Map.groupBy(rows, key)]
  .map(([value, items]) => [value ?? "—", items.length]).sort(([a], [b]) => a.localeCompare(b)));

export function stats(records) {
  const products = records.filter(item => item.productType !== "widget" && item.status !== "DUPLICATE");
  return {
    products: products.length,
    widgets: records.filter(item => item.productType === "widget").length,
    affiliateLinks: products.filter(item => item.affiliateUrl).length,
    pendingLinks: products.filter(item => ["PENDING_GENERATION", "PENDING_APPROVAL", "FAILED"].includes(item.status)).length,
    byStatus: count(products, item => item.status),
    byProvider: count(products, item => item.provider),
    byCountry: count(products, item => item.country),
    byCity: count(products, item => [item.country, item.city].filter(Boolean).join(" / ")),
    byCategory: count(products, item => item.category),
  };
}

export async function catalogIndex(path, records) {
  const files = [...Map.groupBy(records, segment)].map(([file, items]) => ({
    file, country: items[0].country, city: items[0].city, products: items.length,
    providers: [...new Set(items.map(item => item.provider))].sort(),
    publications: [...new Set(items.flatMap(item => item.relevantPublications))].sort(),
  })).sort((a, b) => a.file.localeCompare(b.file));
  await writeJson(join(path, "index.json"), { version: 1, stats: stats(records), files });
}

export async function withLock(path, action) {
  await mkdir(path, { recursive: true });
  const lockPath = join(path, ".catalog.lock");
  const lock = await open(lockPath, "wx").catch(error => {
    if (error.code === "EEXIST") throw new Error("Catalog write lock exists. Check for an active process before removing " + relative(process.cwd(), lockPath));
    throw error;
  });
  try {
    await lock.writeFile(String(process.pid));
    return await action();
  } finally {
    await lock.close();
    await rm(lockPath, { force: true });
  }
}
