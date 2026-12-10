import assert from "node:assert/strict";
import { dateKey } from "./data.mjs";

const fields = {
  PNR_GSC_DAILY: { dataset: "gsc-site", metrics: { clicks: "clicks", impressions: "impressions", position: "position" } },
  PNR_GA4_DAILY: { dataset: "ga-site", metrics: { sessions: "sessions", active_users: "users", engagement_rate: "engagementRate", bounce_rate: "bounceRate" } },
};

export function importPnrDaily({ site, collectedAt, synthetic, gscFinalThrough, gaFinalThrough, tables, gaTimeZone }) {
  const snapshots = [];
  for (const [tab, grid] of Object.entries(tables)) {
    assert.ok(Object.hasOwn(fields, tab), "Only true daily PNR tabs can be ingested as daily partitions");
    const [header, ...data] = grid;
    assert.ok(header.includes("date"), "Missing date header in " + tab);
    const { dataset, metrics } = fields[tab];
    for (const field of Object.keys(metrics)) assert.ok(header.includes(field), "Missing " + field + " in " + tab);
    const newest = new Map();
    for (const row of data) {
      const date = dateKey(row[header.indexOf("date")]);
      const fetched = String(row[header.indexOf("fetched_at")] ?? "");
      const values = {};
      for (const [column, key] of Object.entries(metrics)) {
        const value = row[header.indexOf(column)];
        if (value !== undefined && value !== "" && value !== null) {
          assert.equal(typeof value, "number", "Use unformatted numbers from Sheets");
          values[key] = value;
        }
      }
      if (dataset === "ga-site") {
        values.engagedSessions = row[header.indexOf("engaged_sessions")] ?? null;
        values.engagementSeconds = row[header.indexOf("engagement_seconds")] ?? null;
        values.pageviews = row[header.indexOf("screen_page_views")] ?? null;
      }
      const previous = newest.get(date);
      assert.ok(!previous || previous.fetched === fetched && JSON.stringify(previous.values) === JSON.stringify(values),
        "Conflicting legacy rows for " + tab + " " + date + ". Export one authoritative row per day.");
      newest.set(date, { fetched, values });
    }
    const finalThrough = dataset === "gsc-site" ? gscFinalThrough : gaFinalThrough;
    if (finalThrough) dateKey(finalThrough);
    for (const [date, {values}] of newest) snapshots.push({
      dataset, date, timeZone: dataset === "gsc-site" ? "America/Los_Angeles" : gaTimeZone,
      observedAt: collectedAt, status: finalThrough && date <= finalThrough ? "final" : "preliminary",
      zeroFill: [], rows: [values],
    });
  }
  return { version: 1, site, synthetic, snapshots };
}
