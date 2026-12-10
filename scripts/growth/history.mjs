import assert from "node:assert/strict";
import path from "node:path";
import { dateKey, ingest, loadArchive, origin, readJson, writeJson } from "./data.mjs";
import { importPnrDaily } from "./import-pnr.mjs";
import { importApiReports } from "./import-api.mjs";
import { growthReport } from "./report.mjs";

const [command, first, second, output] = process.argv.slice(2);
if (command === "inventory") {
  dateKey(first);
  const { getAllContent, getContentRoute } = await import("../../lib/content.js");
  const entries = (await getAllContent()).filter(entry => entry.contentType === "article" && !entry.draft);
  const snapshot = { version: 1, site: origin, synthetic: false, snapshots: [{
    dataset: "publications", date: first, timeZone: "UTC", status: "final", observedAt: new Date().toISOString(),
    rows: entries.map(entry => ({
      url: getContentRoute(entry), country: entry.country, city: entry.city, title: entry.title,
      publishedAt: entry.publishedAt, updatedAt: entry.updatedAt, contentType: entry.contentType,
      indexable: !entry.noindex,
      clusters: [entry.countrySlug + "/" + entry.citySlug, ...(entry.topics || [])],
      providers: [...entry.affiliateLinks, ...entry.affiliateWidgets].map(affiliate => affiliate.provider),
    })),
  }] };
  if (second) await writeJson(second, snapshot);
  else console.log(JSON.stringify(snapshot, null, 2));
} else if (["ingest", "legacy", "api"].includes(command)) {
  assert.ok(first && second, "Provide archive directory and input JSON");
  const input = await readJson(second);
  const bundle = command === "legacy" ? importPnrDaily(input) : command === "api" ? importApiReports(input) : input;
  console.log(JSON.stringify(await ingest(path.resolve(first), bundle)));
} else if (command === "report") {
  assert.ok(first && second, "Provide archive directory and report date");
  const report = growthReport(await loadArchive(path.resolve(first)), second);
  if (output) await writeJson(output, report);
  else console.log(JSON.stringify(report, null, 2));
} else {
  throw new Error("Usage: history.mjs inventory DATE [FILE] | ingest|legacy|api DIR FILE | report DIR DATE [FILE]");
}
