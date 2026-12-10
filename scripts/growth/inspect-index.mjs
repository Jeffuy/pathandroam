import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { canonical, origin, readJson, readOptional, writeJson } from "./data.mjs";

export function inspectionEvidence(payload, checkedAt) {
  const index = payload.inspectionResult?.indexStatusResult;
  if (!index) return { status: "unavailable", checkedAt };
  const coverage = index.coverageState || null;
  let status = "unknown";
  if (/^discovered\s*[-–]/i.test(coverage || "") && /not indexed/i.test(coverage)) status = "discovered-not-indexed";
  else if (/^crawled\s*[-–]/i.test(coverage || "") && /not indexed/i.test(coverage)) status = "crawled-not-indexed";
  else if (index.verdict === "PASS") status = "indexed";
  else if (/^(FAIL|NEUTRAL)$/.test(index.verdict || "")) status = "not-indexed";
  return { status, checkedAt, coverage, verdict: index.verdict || null, lastCrawlTime: index.lastCrawlTime || null,
    robotsTxtState: index.robotsTxtState || null, indexingState: index.indexingState || null,
    pageFetchState: index.pageFetchState || null, googleCanonical: index.googleCanonical || null,
    userCanonical: index.userCanonical || null };
}

export async function inspectIndex({ report, previous, property, token, limit = 5, ttlDays = 7,
  fetcher = fetch, now = new Date() }) {
  assert.equal(report.site, origin, "A production-origin monitor report is required");
  assert.ok(report.sitemapComplete, "A complete production sitemap is required");
  assert.ok(token, "Set PNR_GSC_ACCESS_TOKEN in the running process");
  assert.ok([origin + "/", "sc-domain:" + new URL(origin).hostname.replace(/^www\./, "")].includes(property),
    "Use the exact verified URL-prefix or domain property");
  assert.ok(Number.isInteger(limit) && limit >= 1 && limit <= 25);
  assert.ok(Number.isInteger(ttlDays) && ttlDays >= 1 && ttlDays <= 90);
  const old = previous?.site === origin && previous?.property === property ? previous.results : {};
  const results = { ...old };
  const cutoff = now.getTime() - ttlDays * 86400000;
  const fresh = new Set(report.changes?.added || []);
  const candidates = Object.keys(report.sitemap).filter(route => !results[canonical(route)]?.checkedAt ||
    Date.parse(results[canonical(route)].checkedAt) < cutoff).sort((a, b) =>
    Number(fresh.has(b)) - Number(fresh.has(a)) || Number(Boolean(results[canonical(a)])) -
    Number(Boolean(results[canonical(b)])) || String(report.sitemap[b] || "").localeCompare(String(report.sitemap[a] || "")));
  const checkedAt = now.toISOString();
  const failures = [];
  let checked = 0;
  for (const route of candidates.slice(0, limit)) {
    const inspectionUrl = canonical(route);
    try {
      const result = await fetcher("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(12000),
        headers: { authorization: "Bearer " + token, "content-type": "application/json" },
        body: JSON.stringify({ inspectionUrl, siteUrl: property, languageCode: "en-US" }),
      });
      if (!result.ok) {
        failures.push({ url: inspectionUrl, http: result.status, retryAfter: result.headers.get("retry-after") });
        await result.body?.cancel().catch(() => {});
        break;
      }
      const evidence = inspectionEvidence(await result.json(), checkedAt);
      if (evidence.status === "unavailable") failures.push({ url: inspectionUrl, reason: "missing-index-evidence" });
      else results[inspectionUrl] = evidence;
      checked++;
    } catch (error) {
      failures.push({ url: inspectionUrl, reason: error.name });
      break;
    }
  }
  return { site: origin, property, checkedAt, checked, limit, deferred: candidates.length - checked, failures, results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({ options: {
    monitor: { type: "string" }, property: { type: "string" }, output: { type: "string" },
    limit: { type: "string", default: "5" }, "ttl-days": { type: "string", default: "7" },
  } });
  assert.ok(values.monitor && values.output && values.property, "Use --monitor FILE --property PROPERTY --output FILE");
  const report = await inspectIndex({ report: await readJson(values.monitor), previous: await readOptional(values.output),
    property: values.property, token: process.env.PNR_GSC_ACCESS_TOKEN, limit: Number(values.limit),
    ttlDays: Number(values["ttl-days"]) });
  await writeJson(values.output, report);
  console.log(JSON.stringify({ checked: report.checked, deferred: report.deferred, failures: report.failures.length }));
  if (report.failures.length) process.exitCode = 1;
}
