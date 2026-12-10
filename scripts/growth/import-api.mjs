import assert from "node:assert/strict";
import { dateKey, origin, shift } from "./data.mjs";

const gscDimensions = {
  "gsc-site": ["date"], "gsc-page": ["date", "page"],
  "gsc-query-page": ["date", "page", "query", "device", "country"],
};
const affiliateEvents = {
  affiliate_click: "affiliateClicks", affiliate_impression: "ctaImpressions",
  affiliate_widget_impression: "widgetImpressions",
};
const gaFields = {
  date: "date", pagePath: "url", landingPage: "url", deviceCategory: "device", country: "visitorCountry",
  sessionDefaultChannelGroup: "channel", sessionSourceMedium: "source", eventName: "event",
  "customEvent:affiliate_provider": "provider", "customEvent:affiliate_key": "productKey",
  "customEvent:affiliate_type": "service", "customEvent:placement": "placement", "customEvent:position": "position",
  sessions: "sessions", activeUsers: "users", screenPageViews: "pageviews", engagedSessions: "engagedSessions",
  userEngagementDuration: "engagementSeconds", engagementRate: "engagementRate", bounceRate: "bounceRate",
};
const coreGa = {
  "ga-site": [], "ga-page": ["pagePath"], "ga-landing": ["landingPage"],
  "ga-channel": ["sessionDefaultChannelGroup"], "ga-source": ["sessionSourceMedium"], "ga-country": ["country"],
  "ga-affiliate": ["pagePath", "eventName"],
};
const gaMetrics = new Set(["sessions", "activeUsers", "screenPageViews", "engagedSessions",
  "userEngagementDuration", "engagementRate", "bounceRate"]);
const gaDimensions = Object.keys(gaFields).filter(field => !gaMetrics.has(field));
const affiliateGaDimensions = new Set(gaDimensions.filter(name =>
  ["date", "pagePath", "deviceCategory", "sessionDefaultChannelGroup", "eventName"].includes(name) || name.startsWith("customEvent:")));
const unreported = new Set(["(not set)", "(other)", ""]);

function googleSearch(report) {
  const options = report.request;
  assert.ok([origin + "/", "sc-domain:" + new URL(origin).hostname.replace(/^www\./, "")].includes(report.property),
    "Unexpected Search Console property");
  const allowed = gscDimensions[report.dataset];
  const required = allowed.filter(field => !["device", "country"].includes(field));
  assert.ok(required.every(field => options.dimensions.includes(field)), "Missing Search Console dimensions");
  assert.equal(options.startDate, report.from, "GSC request start date differs from the declared range");
  assert.equal(options.endDate, report.to, "GSC request end date differs from the declared range");
  assert.ok(options.dimensions.every(field => allowed.includes(field)) &&
    options.dimensions.length === new Set(options.dimensions).size, "Unexpected Search Console dimensions");
  assert.equal(options.type ?? "web", "web");
  const rows = report.response.rows || [];
  const output = rows.flatMap(row => {
    const values = Object.fromEntries(options.dimensions.map((field, index) => [field, row.keys[index]]));
    if (values.query && /[@<>\r\n]/.test(values.query)) return [];
    return [{ date: values.date, url: values.page, query: values.query, device: values.device,
      visitorCountry: values.country, clicks: row.clicks, impressions: row.impressions, position: row.position }];
  });
  return { rows: output, status: options.dataState === "final" && !report.response.metadata?.first_incomplete_date ? "final" : "preliminary",
    timeZone: "America/Los_Angeles" };
}

function googleAnalytics(report) {
  assert.ok(/^\d+$/.test(report.propertyId || "") && report.scopeVerified === true,
    "Verify the GA4 property and canonical host scope");
  const response = report.response;
  const dimensionNames = response.dimensionHeaders.map(item => item.name);
  const metricNames = response.metricHeaders.map(item => item.name);
  const allowed = report.dataset === "ga-affiliate" ? affiliateGaDimensions : new Set(["date", ...coreGa[report.dataset]]);
  assert.ok(["date", ...coreGa[report.dataset]].every(field => dimensionNames.includes(field)) &&
    dimensionNames.every(field => allowed.has(field)) && dimensionNames.length === new Set(dimensionNames).size,
  "Unexpected GA4 dimensions for this dataset");
  assert.ok(report.dataset === "ga-affiliate" ? metricNames.length === 1 && metricNames[0] === "eventCount"
    : metricNames.every(field => gaMetrics.has(field)), "Unexpected GA4 metrics");

  const rows = response.rows || [];
  const meta = response.metadata || {};
  const partial = (response.rowCount ?? 0) !== rows.length || meta.subjectToThresholding || meta.dataLossFromOtherRow ||
    meta.samplingMetadatas?.length;
  const status = partial ? "partial" : report.settled === true ? "final" : "preliminary";
  const fillEventCounterparts = status === "final" && report.eventScopeVerified === true;
  const groups = new Map();
  const output = [];
  for (const row of rows) {
    const dims = Object.fromEntries(dimensionNames.map((field, index) => {
      const value = row.dimensionValues[index].value;
      const name = gaFields[field];
      return [name, field === "date" ? value.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3") :
        unreported.has(value) ? null : value];
    }));
    if (["ga-page", "ga-landing", "ga-affiliate"].includes(report.dataset) && !dims.url) continue;
    if (["ga-channel", "ga-source", "ga-country"].includes(report.dataset) && Object.values(dims).includes(null)) continue;
    if (report.dataset !== "ga-affiliate") {
      const metrics = Object.fromEntries(metricNames.map((field, index) => [gaFields[field], Number(row.metricValues[index].value)]));
      output.push({ ...dims, ...metrics });
      continue;
    }
    const { event, ...segment } = dims;
    assert.ok(Object.hasOwn(affiliateEvents, event), "Unexpected affiliate event");
    const key = JSON.stringify(segment);
    const group = groups.get(key) || { ...segment };
    const field = affiliateEvents[event];
    assert.ok(!Object.hasOwn(group, field), "Duplicate GA event row for one segment");
    group[field] = Number(row.metricValues[0].value);
    groups.set(key, group);
  }
  for (const group of groups.values()) {
    if (fillEventCounterparts) {
      for (const field of Object.values(affiliateEvents)) group[field] ??= 0;
    }
    output.push(group);
  }
  return { rows: output, status, timeZone: meta.timeZone };
}

export function importApiReports({ site, synthetic, reports }) {
  assert.equal(site, origin);
  const snapshots = [];
  for (const report of reports) {
    const begin = dateKey(report.from);
    const end = dateKey(report.to);
    assert.ok(begin <= end && end < shift(begin, 32), "Provide an explicit report range of at most 32 days");
    const { rows, status, timeZone } = Object.hasOwn(gscDimensions, report.dataset) ? googleSearch(report) : googleAnalytics(report);
    const byDate = Map.groupBy(rows, row => row.date);
    for (const date of byDate.keys()) assert.ok(dateKey(date) >= begin && date <= end, "Response date fell outside the requested range");
    for (let date = begin; date <= end; date = shift(date, 1)) {
      snapshots.push({
        dataset: report.dataset, date, timeZone, status, observedAt: report.observedAt, zeroFill: [],
        rows: (byDate.get(date) || []).map(({ date: dateIgnored, ...row }) => row),
      });
    }
  }
  return { site, version: 1, synthetic, snapshots };
}
