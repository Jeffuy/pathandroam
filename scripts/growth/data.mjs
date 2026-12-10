import assert from "node:assert/strict";
import { mkdir, open, readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { siteConfig } from "../../lib/site-config.js";

export const origin = new URL(siteConfig.siteUrl).origin;
export const readJson = async (file) => JSON.parse((await readFile(file, "utf8")).replace(/^\uFEFF/, ""));
export function dateKey(value) {
  assert.match(value, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Date(value).toISOString().slice(0, 10), value, "Invalid calendar date");
  return value;
}
export function shift(date, days) {
  const result = new Date(dateKey(date));
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}
export function canonical(value) {
  assert.ok(typeof value === "string" && /^(\/(?!\/)|https:\/\/)/.test(value), "Expected a page path or full URL");
  const url = new URL(value, origin);
  assert.equal(url.origin, origin, "Foreign page URL");
  assert.ok(!url.username && !url.password && !url.pathname.includes("%"), "Unexpected encoded or private URL path");
  assert.match(url.pathname, /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/|$))*$/, "Unexpected editorial URL path");
  return origin + (url.pathname.replace(/\/+$/, "") || "/");
}

export async function writeJson(file, value) {
  await mkdir(path.dirname(file), { recursive: true });
  const temp = file + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temp, JSON.stringify(value, null, 2) + "\n", { flag: "wx" });
    await rename(temp, file);
  } finally {
    await unlink(temp).catch(error => { if (error.code !== "ENOENT") throw error; });
  }
}
export async function readOptional(file) {
  try { return await readJson(file); } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}
export async function withLock(directory, run) {
  await mkdir(directory, { recursive: true });
  const file = path.join(directory, ".import.lock");
  const lock = await open(file, "wx");
  try { return await run(); } finally {
    await lock.close();
    await unlink(file);
  }
}

const search = ["clicks", "impressions", "position"];
const traffic = ["sessions", "users", "pageviews", "engagedSessions", "engagementSeconds", "engagementRate", "bounceRate"];
const dimensions = {
  "gsc-site": [], "gsc-page": ["url"], "gsc-query-page": ["url", "query", "device", "visitorCountry"],
  "ga-site": [], "ga-page": ["url"], "ga-landing": ["url"], "ga-channel": ["channel"],
  "ga-source": ["source"], "ga-country": ["visitorCountry"],
  "ga-affiliate": ["url", "provider", "productKey", "service", "placement", "position", "device", "channel"],
  "publications": ["url"],
};
export const dailyDatasets = Object.keys(dimensions);
export function metricKeys(dataset) {
  if (dataset.startsWith("gsc-")) return search;
  if (dataset === "ga-affiliate") return ["affiliateClicks", "ctaImpressions", "widgetImpressions"];
  if (dataset === "publications") return [];
  return traffic;
}
const safeLabel = (label) => {
  assert.ok(typeof label === "string" && label.length > 0 && label.length <= 160 &&
    !/[@<>\r\n]/.test(label), "Invalid reporting dimension or potential personal data");
  return label;
};
function normalizeRow(dataset, row) {
  const attrs = Object.fromEntries(dimensions[dataset].map(key => {
    const value = row[key] ?? null;
    if (key === "url") return [key, canonical(value)];
    return [key, value === null ? null : safeLabel(String(value))];
  }));
  if (dataset === "publications") return {
    ...attrs,
    title: safeLabel(row.title),
    publishedAt: dateKey(row.publishedAt),
    updatedAt: row.updatedAt ? dateKey(row.updatedAt) : null,
    country: safeLabel(row.country),
    city: safeLabel(row.city),
    contentType: safeLabel(row.contentType),
    clusters: [...new Set((row.clusters || []).map(safeLabel))].sort(),
    providers: [...new Set((row.providers || []).map(safeLabel))].sort(),
    indexable: row.indexable === true,
  };
  for (const key of ["query", "source", "visitorCountry", "channel"]) {
    if (key in attrs && dataset !== "ga-affiliate" && !attrs[key] &&
      !(dataset === "gsc-query-page" && key === "visitorCountry")) {
      throw new Error("Missing required dimension " + key);
    }
  }
  for (const key of metricKeys(dataset)) {
    const value = row[key] ?? null;
    assert.ok(value === null || (Number.isFinite(value) && value >= 0), "Invalid " + key);
    if (key.endsWith("Rate")) {
      assert.ok(value === null || value <= 1, "Rate must be a fraction");
    } else if (!["position", "engagementSeconds"].includes(key)) {
      assert.ok(value === null || Number.isSafeInteger(value), "Invalid integer count " + key);
    }
    attrs[key] = value;
  }
  if (dataset.startsWith("gsc-")) {
    if (attrs.impressions === 0) attrs.position = null;
    assert.ok(attrs.clicks === null || attrs.impressions === null || attrs.clicks <= attrs.impressions);
  }
  return attrs;
}

export function normalizeBundle(bundle) {
  assert.equal(bundle.version, 1);
  assert.equal(bundle.site, origin, "Expected an explicit Path & Roam source scope");
  assert.equal(typeof bundle.synthetic, "boolean", "Declare fixture status explicitly");
  assert.ok(Array.isArray(bundle.snapshots) && bundle.snapshots.length > 0, "Expected snapshots");
  const partitions = new Set();
  return bundle.snapshots.map(snapshot => {
    const { dataset, date, timeZone, status, rows } = snapshot;
    assert.ok(Object.hasOwn(dimensions, dataset), "Unknown source dataset");
    assert.ok(["final", "preliminary", "partial"].includes(status), "Unknown dataset status");
    new Intl.DateTimeFormat("en", { timeZone });
    assert.ok(timeZone, "Source timezone required");
    dateKey(date);
    assert.ok(Number.isFinite(Date.parse(snapshot.observedAt)) && /Z$/.test(snapshot.observedAt),
      "Expected UTC extraction timestamp");
    const id = dataset + "/" + date;
    assert.ok(!partitions.has(id), "Duplicate partition " + id);
    partitions.add(id);
    assert.ok(Array.isArray(rows), "Expected rows for " + id);
    const normalized = rows.map(row => normalizeRow(dataset, row));
    const keyOf = row => JSON.stringify(dimensions[dataset].map(field => row[field]));
    normalized.sort((a, b) => keyOf(a).localeCompare(keyOf(b)));
    assert.equal(new Set(normalized.map(keyOf)).size, rows.length, "Duplicate row keys in " + id);
    const zeroFill = [...new Set(snapshot.zeroFill || [])].sort();
    assert.ok(zeroFill.every(key => metricKeys(dataset).includes(key) && key !== "position"));
    assert.ok(!zeroFill.length || status === "final", "Only exhaustive finalized extracts can certify omitted zeros");
    return { version: 1, synthetic: bundle.synthetic, dataset, date, timeZone, status,
      observedAt: new Date(snapshot.observedAt).toISOString(), zeroFill, rows: normalized };
  });
}
const precedence = { partial: 0, preliminary: 1, final: 2 };
export async function ingest(directory, bundle) {
  const partitions = normalizeBundle(bundle);
  return withLock(directory, async () => {
    const modeFile = path.join(directory, "mode.json");
    const mode = await readOptional(modeFile);
    assert.ok(!mode || mode.synthetic === bundle.synthetic, "Synthetic and production archives are separate");
    const changes = [];
    for (const part of partitions) {
      const file = path.join(directory, part.dataset, part.date + ".json");
      const old = await readOptional(file);
      if (old) {
        assert.equal(old.timeZone, part.timeZone, "Cannot change a partition timezone");
        if (precedence[part.status] < precedence[old.status] || part.observedAt < old.observedAt) continue;
        if (JSON.stringify(part) === JSON.stringify(old)) continue;
        assert.notEqual(part.observedAt, old.observedAt, "Conflicting extracts share an observation timestamp");
      }
      changes.push([file, part]);
    }
    if (!mode) await writeJson(modeFile, { synthetic: bundle.synthetic });
    for (const [file, part] of changes) await writeJson(file, part);
    return { accepted: changes.length, unchanged: partitions.length - changes.length, synthetic: bundle.synthetic };
  });
}

export async function loadArchive(directory) {
  const mode = await readJson(path.join(directory, "mode.json"));
  const snapshots = await Promise.all(dailyDatasets.map(async dataset => {
    const folder = path.join(directory, dataset);
    const files = await readdir(folder).catch(error => {
      if (error.code === "ENOENT") return [];
      throw error;
    });
    return Promise.all(files.filter(x => /^\d{4}-\d{2}-\d{2}\.json$/.test(x)).sort()
      .map(file => readJson(path.join(folder, file))));
  }));
  return { ...mode, snapshots: snapshots.flat() };
}
