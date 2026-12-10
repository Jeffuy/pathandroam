import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { canonical, ingest, loadArchive, origin, readJson } from "../scripts/growth/data.mjs";
import { importPnrDaily } from "../scripts/growth/import-pnr.mjs";
import { importApiReports } from "../scripts/growth/import-api.mjs";
import { growthReport } from "../scripts/growth/report.mjs";
import { dashboard } from "../scripts/growth/dashboard.mjs";
import { decimalSum, importActions, normalizeActions, revenueReport } from "../scripts/growth/travelpayouts.mjs";
import { monitor, robotsAllows } from "../scripts/growth/production-monitor.mjs";
import { inspectIndex, inspectionEvidence } from "../scripts/growth/inspect-index.mjs";

const fixture = file => readJson(new URL("./fixtures/growth/" + file + ".synthetic.json", import.meta.url));
const end = "2026-12-10";
const temp = async fn => {
  const root = path.resolve(tmpdir());
  const directory = await mkdtemp(path.join(root, "pnr-growth-test-"));
  try { return await fn(directory); } finally {
    assert.equal(path.dirname(directory), root);
    await rm(directory, { recursive: true, force: true });
  }
};

test("archive replay, overlapping slugs, clear zeros, partial cohorts and same-segment CTA counts", () => temp(async directory => {
  const input = await fixture("daily");
  assert.equal((await ingest(directory, input)).accepted, input.snapshots.length);
  assert.equal((await ingest(directory, input)).accepted, 0);
  await assert.rejects(ingest(directory, { ...input, site: "https://other.example" }), /source scope/);
  await assert.rejects(ingest(directory, { ...input, synthetic: false }), /separate/);
  const old = { ...input, snapshots: [{ ...input.snapshots[1], status: "preliminary", observedAt: end + "T23:00:00Z" }] };
  assert.equal((await ingest(directory, old)).accepted, 0);
  const report = growthReport(await loadArchive(directory), end);
  assert.equal(report.pages.length, 2);
  assert.equal(report.pages[0].windows[0].search.clicks.value, 2);
  assert.equal(report.pages[0].windows[0].search.position, 9);
  assert.equal(report.pages[1].windows[0].search.impressions.value, 0);
  assert.equal(report.pages[1].windows[0].views.pageviews.value, null);
  assert.equal(report.pages[0].windows[0].affiliates.commercialCtr, 1 / 6);
  assert.equal(report.pages[0].windows[0].elapsed, false);
  assert.equal(report.pages[0].firstClick.exactWithinArchive, true);
  assert.equal(report.periods[0].analytics.engagementRate, 5 / 8);
  assert.equal(report.periods[1].analytics.users.value, null);
  assert.equal(report.periods[1].current.impressions.value, null);
  assert.equal(report.periods[1].current.impressions.observed, 25);
  assert.match(dashboard(report), /Datos sintéticos de prueba/);
  assert.match(dashboard(report), /Sin datos/);
  assert.equal(canonical(report.pages[0].url + "?utm_source=fixture"), report.pages[0].url);
  assert.throws(() => canonical("https://other.example/one-day-itinerary"), /Foreign/);
}));

test("verified daily tabs map counts and rates; rolling page totals are never converted into daily history", () => {
  const base = { site: origin, synthetic: true, collectedAt: end + "T20:00:00Z", gaTimeZone: "UTC", gaFinalThrough: end };
  const rows = [["date", "sessions", "active_users", "engagement_rate", "bounce_rate"], [end, 4, 3, 0.75, 0.25]];
  const input = importPnrDaily({ ...base, tables: { PNR_GA4_DAILY: rows } });
  assert.equal(input.snapshots[0].rows[0].engagementRate, 0.75);
  assert.equal(input.snapshots[0].status, "final");
  assert.throws(() => importPnrDaily({ ...base, tables: { PNR_GSC_PAGES: rows } }), /true daily/);
});

test("Google API adapter does not invent empty day counts or treat thresholded metrics as zero", () => {
  const search = { dataset: "gsc-query-page", property: "sc-domain:pathandroam.com",
    from: "2026-12-09", to: end, observedAt: end + "T20:00:00Z",
    request: { startDate: "2026-12-09", endDate: end, dataState: "final", dimensions: ["date", "page", "query"] },
    response: { rows: [{ keys: [end, origin + "/ireland/fixture-city/one-day-itinerary", "fixture query"],
      clicks: 1, impressions: 12, position: 11 }] } };
  const searchBundle = importApiReports({ site: origin, synthetic: true, reports: [search] });
  assert.deepEqual(searchBundle.snapshots[0].rows, []);
  assert.deepEqual(searchBundle.snapshots[0].zeroFill, []);
  assert.equal(searchBundle.snapshots[1].rows[0].position, 11);
  assert.throws(() => importApiReports({ site: origin, synthetic: true, reports: [{ ...search, from: end }] }), /start date/);

  const request = { dataset: "ga-affiliate", from: end, to: end, observedAt: end + "T20:00:00Z",
    propertyId: "999999", scopeVerified: true, settled: true, eventScopeVerified: true };
  const response = {
    metadata: { timeZone: "UTC", subjectToThresholding: true }, rowCount: 1,
    dimensionHeaders: ["date", "pagePath", "eventName"].map(name => ({ name })),
    metricHeaders: [{ name: "eventCount" }],
    rows: [{ dimensionValues: ["20261210", "/ireland/fixture-city/one-day-itinerary", "affiliate_impression"].map(value => ({ value })),
      metricValues: [{ value: "30" }] }],
  };
  const input = { site: origin, synthetic: true, reports: [{ ...request, response }] };
  const [partial] = importApiReports(input).snapshots;
  assert.equal(partial.status, "partial");
  assert.equal(partial.rows[0].affiliateClicks, undefined);
  response.metadata.subjectToThresholding = false;
  const [complete] = importApiReports(input).snapshots;
  assert.equal(complete.rows[0].affiliateClicks, 0);
  assert.deepEqual(complete.zeroFill, []);
});

test("Travelpayouts uses exact campaign/SubID, preserves revisions, and keeps confirmed commission separate from cash", () => temp(async directory => {
  const input = await fixture("travelpayouts");
  assert.equal((await importActions(directory, input)).appended, 1);
  assert.equal((await importActions(directory, input)).appended, 0);
  const snapshot = await readJson(path.join(directory, "travelpayouts.json"));
  const report = revenueReport(snapshot, end, end);
  assert.equal(report.byProgram[0].confirmedCommission, "2.15");
  assert.equal(report.byProgram[0].disbursedCommission, null);
  assert.equal(report.byAttributedPage[0].productKey, "fixture-transfer");
  assert.equal(decimalSum(["2.15", "-2.001"]), "0.149");
  const next = structuredClone(input);
  next.pages[0].results[0].updated_at = end + " 18:01:00";
  next.pages[0].results[0].state = "canceled";
  assert.equal((await importActions(directory, next)).appended, 1);
  assert.equal(revenueReport(await readJson(path.join(directory, "travelpayouts.json")), end, end).byProgram[0].cancelledObserved, 1);
  next.pages[0].total_rows++;
  assert.throws(() => normalizeActions(next), /Incomplete provider export/);
  next.pages[0].total_rows--;
  next.pages[0].results[0].sub_id = "other-project";
  assert.equal(normalizeActions(next).unmappedExcluded, 1);
}));

const article = "/ireland/fixture-city/one-day-itinerary";
const html = (route, body) => new Response('<title>Fixture</title><link rel="canonical" href="' +
  origin + (route === "/" ? "" : route) + '"><meta name="description" content="Fixture">' +
  '<script>(self.__next_s ||= []).push(["about:blank",{"id":"travelpayouts-drive"}])</script><main><h1>Fixture</h1>' +
  body + "</main>", { headers: { "content-type": "text/html" } });
test("production monitor is origin-bound and detects missing disclosures, broken paths and real sitemap changes", async () => {
  const requests = [];
  const mock = async (url, opts) => {
    requests.push([url.href, opts.method]);
    assert.equal(url.origin, origin);
    assert.equal(opts.redirect, "manual");
    switch (url.pathname) {
      case "/robots.txt":
        return new Response("User-agent: *\nDisallow:\nSitemap: " + origin + "/sitemap.xml");
      case "/sitemap.xml":
        return new Response("<urlset><url><loc>" + origin + "/</loc></url><url><loc>" + origin + article + "</loc></url></urlset>");
      case "/":
        return html("/", '<a href="' + article + '">Guide</a><a href="/missing">Broken</a>');
      case article:
        return html(article, '<article>Decision text<a rel="sponsored nofollow noopener" href="https://outside.invalid/offer">Book</a></article>');
      default:
        return new Response(null, { status: 404 });
    }
  };
  const evidence = await monitor({ fetcher: mock, assets: 0,
    previous: { site: origin, sitemapComplete: true, sitemap: { "/": null, "/old": null } } });
  assert.deepEqual(evidence.changes, { added: [article], removed: ["/old"] });
  assert.deepEqual(evidence.coverage.orphanCandidates, []);
  assert.ok(evidence.findings.some(row => row.code === "affiliate-disclosure-missing"));
  assert.ok(evidence.findings.some(row => row.code === "broken-internal-link"));
  assert.ok(!evidence.findings.some(row => row.code === "canonical-mismatch"));
  assert.ok(!requests.some(([url]) => url.includes("outside.invalid")));
  const limited = await monitor({ fetcher: mock, limit: 1, assets: 0 });
  assert.equal(limited.coverage.orphanCandidates, null);
  assert.equal(robotsAllows("User-agent: *\nDisallow: /x\nAllow: /x/public$", "/x/public"), true);
  assert.equal(robotsAllows("User-agent: *\nDisallow: /\nUser-agent: Googlebot\nDisallow: /secret", "/guide"), true);
  assert.equal(robotsAllows("User-agent: *\nDisallow: /\nUser-agent: Googlebot\nDisallow: /secret", "/secret"), false);
});

test("index inspection uses verified property, a freshness cache and a stop on API failure", async () => {
  const indexed = { inspectionResult: { indexStatusResult: { verdict: "PASS", coverageState: "Submitted and indexed" } } };
  const pending = { inspectionResult: { indexStatusResult: { verdict: "NEUTRAL", coverageState: "Discovered - currently not indexed" } } };
  assert.equal(inspectionEvidence(indexed, end).status, "indexed");
  assert.equal(inspectionEvidence(pending, end).status, "discovered-not-indexed");
  const data = await inspectIndex({
    report: { site: origin, sitemapComplete: true, sitemap: { "/": null, [article]: end }, changes: { added: [article] } },
    property: "sc-domain:pathandroam.com", token: "fixture-token", now: new Date(end), limit: 1,
    fetcher: async (url, opts) => {
      assert.equal(new URL(url).hostname, "searchconsole.googleapis.com");
      assert.equal(JSON.parse(opts.body).inspectionUrl, origin + article);
      return Response.json(pending);
    },
  });
  assert.equal(data.deferred, 1);
  assert.equal(data.results[origin + article].status, "discovered-not-indexed");
  const retry = await inspectIndex({
    report: { site: origin, sitemapComplete: true, sitemap: { "/": null, [article]: end } },
    previous: data, property: data.property, token: "fixture-token", now: new Date(end), limit: 2,
    fetcher: async (_, opts) => {
      assert.equal(JSON.parse(opts.body).inspectionUrl, origin + "/");
      return new Response(null, { status: 429 });
    },
  });
  assert.equal(retry.checked, 0);
  assert.equal(retry.failures[0].http, 429);
  assert.deepEqual(retry.results, data.results);
});
