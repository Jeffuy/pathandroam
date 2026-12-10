import { dateKey, metricKeys, shift } from "./data.mjs";

const ranges = [7, 14, 30, 60, 90];
const affiliateDimensions = ["url", "provider", "productKey", "service", "placement", "position", "device", "channel"];
const groupsBy = (rows, keyOf) => Map.groupBy(rows, keyOf);
const sum = (rows, key) => rows.reduce((total, row) => total + (row[key] ?? 0), 0);
const ratio = (count, denominator) => count === null || !denominator ? null : count / denominator;

function dailyMetric(snapshot, rows, key) {
  if (!snapshot || snapshot.status !== "final") return null;
  if (!rows.length) return snapshot.zeroFill.includes(key) ? 0 : null;
  if (rows.some(row => row[key] === null)) return null;
  return sum(rows, key);
}

function summarizeWindow(series, start, end, predicate = () => true) {
  const keys = metricKeys(series.dataset).filter(key => !key.endsWith("Rate"));
  const rates = { engagementRate: { weighted: 0, sessions: 0, complete: true }, bounceRate: { weighted: 0, sessions: 0, complete: true } };
  const timeZones = new Set();
  const stats = Object.fromEntries(keys.map(key => [key, { observed: 0, days: 0 }]));
  let days = 0;
  let weightedPosition = 0;
  let positionWeight = 0;
  let rankComplete = true;
  for (let date = start; date <= end; date = shift(date, 1)) {
    const snapshot = series.days.get(date);
    const rows = series.rowsAt ? series.rowsAt(date) : snapshot?.rows.filter(predicate) || [];
    if (snapshot) timeZones.add(snapshot.timeZone);
    days++;
    if (keys.includes("sessions")) {
      for (const [field, rate] of Object.entries(rates)) {
        const sessions = dailyMetric(snapshot, rows, "sessions");
        if (sessions === null || rows.some(row => row.sessions > 0 && row[field] === null)) rate.complete = false;
        else if (sessions > 0) {
          rate.sessions += sessions;
          rate.weighted += rows.reduce((total, row) => total + (row[field] || 0) * (row.sessions || 0), 0);
        }
      }
    }
    for (const key of keys.filter(key => key !== "position")) {
      const value = dailyMetric(snapshot, rows, key);
      if (value === null) continue;
      stats[key].observed += value;
      stats[key].days++;
    }
    if (keys.includes("position")) {
      const impressions = dailyMetric(snapshot, rows, "impressions");
      if (impressions === null || rows.some(row => row.impressions > 0 && row.position === null)) {
        rankComplete = false;
      } else {
        weightedPosition += rows.reduce((count, row) => count + (row.position || 0) * (row.impressions || 0), 0);
        positionWeight += impressions;
      }
    }
  }
  const coherentDates = timeZones.size <= 1;
  const metrics = Object.fromEntries(keys.filter(key => key !== "position").map(key => {
    const { observed, days: covered } = stats[key];
    return [key, {
      value: coherentDates && days > 0 && covered === days && (key !== "users" || days === 1) ? observed : null,
      observed: coherentDates && covered && (key !== "users" || days === 1) ? observed : null,
      coveredDays: covered, expectedDays: days,
    }];
  }));
  if (keys.includes("position")) {
    metrics.ctr = ratio(metrics.clicks.value, metrics.impressions.value);
    metrics.position = coherentDates && rankComplete ? ratio(weightedPosition, positionWeight) : null;
  }
  if (series.dataset === "ga-affiliate") {
    metrics.commercialCtr = ratio(metrics.affiliateClicks.value, metrics.ctaImpressions.value);
  }
  if (metrics.engagedSessions) {
    const reportedRate = ({ complete, sessions, weighted }) => coherentDates && complete ? ratio(weighted, sessions) : null;
    metrics.engagementRate = ratio(metrics.engagedSessions.value, metrics.sessions.value) ?? reportedRate(rates.engagementRate);
    metrics.bounceRate = reportedRate(rates.bounceRate) ?? (metrics.engagementRate === null ? null : 1 - metrics.engagementRate);
  }
  return metrics;
}

function firstSignal(series, start, end, key) {
  let contiguous = true;
  for (let date = start; date <= end; date = shift(date, 1)) {
    const snapshot = series.days.get(date);
    const value = dailyMetric(snapshot, series.rowsAt(date), key);
    if (value > 0) return { date, exactWithinArchive: contiguous };
    if (value === null) contiguous = false;
  }
  return { date: null, exactWithinArchive: false };
}

const trend = (current, previous) => current === null || previous === null
  ? null : { absolute: current - previous, relative: previous > 0 ? (current - previous) / previous : null };

function querySignals(series, start, end) {
  const rows = [...series.days.values()].filter(day => day.status === "final" && day.date >= start && day.date <= end)
    .flatMap(day => day.rows.map(row => ({ ...row, date: day.date })))
    .filter(row => row.impressions > 0 && row.clicks !== null && row.position > 0);
  const weightedRank = values => values.reduce((total, row) => total + row.position * row.impressions, 0) / sum(values, "impressions");
  const groups = groupsBy(rows, row => JSON.stringify([row.query, row.url, row.device, row.visitorCountry]));
  const nearPageOne = [], lowCtr = [], overlappingQueries = [];
  const bucket = position => [1, 4, 8, 11, 16, 21].findLast(bound => position >= bound);
  const peers = groupsBy(rows.filter(row => row.device && row.visitorCountry), row =>
    JSON.stringify([row.device, row.visitorCountry, bucket(row.position)]));
  for (const matches of groups.values()) {
    const [{ query, url, device, visitorCountry }] = matches;
    const impressions = sum(matches, "impressions");
    const position = weightedRank(matches);
    if (impressions >= 200 && position >= 8 && position <= 15) {
      nearPageOne.push({ query, url, device, visitorCountry, impressions, position });
    }
    if (impressions < 300 || !device || !visitorCountry || matches.some(row => bucket(row.position) !== bucket(position))) continue;
    const comparison = (peers.get(JSON.stringify([device, visitorCountry, bucket(position)])) || [])
      .filter(row => row.url !== url);
    const peerImpressions = sum(comparison, "impressions");
    if (peerImpressions < 1000 || new Set(comparison.map(row => row.url)).size < 3) continue;
    const expected = sum(comparison, "clicks") / peerImpressions;
    const clicks = sum(matches, "clicks");
    if (expected * impressions >= 15 && clicks / impressions < expected * 0.6 && expected * impressions - clicks >= 8) {
      lowCtr.push({ query, url, device, visitorCountry, impressions, clicks, expected, peerImpressions });
    }
  }
  for (const matches of groupsBy(rows, row => JSON.stringify([row.query, row.device, row.visitorCountry])).values()) {
    const total = sum(matches, "impressions");
    if (total < 200) continue;
    const contenders = [...groupsBy(matches, row => row.url)].filter(([, values]) =>
      sum(values, "impressions") >= Math.max(50, total * 0.25) && new Set(values.map(row => row.date)).size >= 3);
    if (contenders.length > 1) {
      const [{ query, device, visitorCountry }] = matches;
      overlappingQueries.push({ query, device, visitorCountry, observedImpressions: total, urls: contenders.map(([url]) => url) });
    }
  }
  return { nearPageOne, lowCtr, overlappingQueries };
}

export function growthReport(archive, asOf) {
  dateKey(asOf);
  const snapshots = archive.snapshots.filter(snapshot => snapshot.date <= asOf);
  const byDataset = groupsBy(snapshots, part => part.dataset);
  const series = dataset => ({ dataset, days: new Map((byDataset.get(dataset) || []).map(day => [day.date, day])) });
  const latestPublications = new Map();
  for (const snapshot of (byDataset.get("publications") || []).toSorted((a, b) => a.date.localeCompare(b.date))) {
    for (const row of snapshot.rows) latestPublications.set(row.url, { ...row, observedOn: snapshot.date });
  }
  const search = series("gsc-page");
  const views = series("ga-page");
  const landing = series("ga-landing");
  const affiliates = series("ga-affiliate");
  const affiliateRows = [...affiliates.days.values()].filter(day => day.date >= shift(asOf, -27)).flatMap(day => day.rows);
  const summarize = summarizeWindow;
  function indexRows(source, getKey) {
    const index = new Map([...source.days].map(([date, snapshot]) => [date, groupsBy(snapshot.rows, getKey)]));
    return key => ({ ...source, rowsAt: date => index.get(date)?.get(key) || [] });
  }
  const exactAffiliateKey = row => JSON.stringify(affiliateDimensions.map(field => row[field]));
  const forSearchPage = indexRows(search, row => row.url);
  const forViewPage = indexRows(views, row => row.url);
  const forLandingPage = indexRows(landing, row => row.url);
  const forAffiliatePage = indexRows(affiliates, row => row.url);
  const forAffiliateGroup = indexRows(affiliates, exactAffiliateKey);
  const pages = [...latestPublications.values()].filter(page => page.publishedAt <= asOf).map(page => {
    const pageSearch = forSearchPage(page.url);
    const pageViews = forViewPage(page.url);
    const pageLanding = forLandingPage(page.url);
    const pageAffiliates = forAffiliatePage(page.url);
    const current28 = summarize(pageSearch, shift(asOf, -27), asOf);
    const previous28 = summarize(pageSearch, shift(asOf, -55), shift(asOf, -28));
    const views28 = summarize(pageViews, shift(asOf, -27), asOf);
    const affiliate28 = summarize(pageAffiliates, shift(asOf, -27), asOf);
    return {
      ...page, ageDays: (Date.parse(asOf) - Date.parse(page.publishedAt)) / 86400000,
      firstImpression: firstSignal(pageSearch, page.publishedAt, asOf, "impressions"),
      firstClick: firstSignal(pageSearch, page.publishedAt, asOf, "clicks"),
      current28, previous28,
      impressionTrend: trend(current28.impressions.value, previous28.impressions.value),
      views28, affiliate28,
      windows: ranges.map(days => {
        const plannedEnd = shift(page.publishedAt, days - 1);
        const end = plannedEnd > asOf ? asOf : plannedEnd;
        return { days, through: end, elapsed: plannedEnd <= asOf,
          search: summarize(pageSearch, page.publishedAt, end),
          views: summarize(pageViews, page.publishedAt, end),
          landing: summarize(pageLanding, page.publishedAt, end),
          affiliates: summarize(pageAffiliates, page.publishedAt, end),
        };
      }),
    };
  }).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.url.localeCompare(b.url));

  const periods = [1, 7, 28].map(days => {
    const start = shift(asOf, 1 - days);
    const priorEnd = shift(start, -1);
    const priorStart = shift(priorEnd, 1 - days);
    const siteSearch = series("gsc-site");
    const current = summarize(siteSearch, start, asOf);
    const previous = summarize(siteSearch, priorStart, priorEnd);
    return { days, current, previous, clicks: trend(current.clicks.value, previous.clicks.value),
      impressions: trend(current.impressions.value, previous.impressions.value),
      analytics: summarize(series("ga-site"), start, asOf),
      analyticsPrevious: summarize(series("ga-site"), priorStart, priorEnd),
    };
  });
  const breakdown = (dataset, field) => {
    const source = series(dataset);
    const start = shift(asOf, -27);
    const keys = new Set([...source.days.values()].filter(day => day.date >= start)
      .flatMap(day => day.rows.map(row => row[field])));
    return [...keys].map(key => ({ key, metrics: summarize(source, start, asOf, row => row[field] === key) }));
  };
  const affiliateBreakdowns = [...groupsBy(affiliateRows, exactAffiliateKey)].map(([key, rows]) => ({
    ...Object.fromEntries(affiliateDimensions.map(field => [field, rows[0][field]])),
    metrics: summarize(forAffiliateGroup(key), shift(asOf, -27), asOf),
  }));
  const clusters = [...new Set(pages.flatMap(page => page.clusters))].map(cluster => {
    const members = new Set(pages.filter(page => page.clusters.includes(cluster)).map(page => page.url));
    return { cluster, pages: members.size, search: summarize(search, shift(asOf, -27), asOf, row => members.has(row.url)),
      affiliate: summarize(affiliates, shift(asOf, -27), asOf, row => members.has(row.url)) };
  });
  return { synthetic: archive.synthetic, asOf, periods, pages, clusters, affiliateBreakdowns,
    affiliateTotals: summarize(affiliates, shift(asOf, -27), asOf),
    analyticsBreakdowns: { channels: breakdown("ga-channel", "channel"), sources: breakdown("ga-source", "source"),
      countries: breakdown("ga-country", "visitorCountry"), landings: breakdown("ga-landing", "url") },
    coverage: Object.fromEntries([...byDataset].map(([dataset, partitions]) => [dataset, {
      final: partitions.filter(part => part.status === "final").length,
      timeZones: [...new Set(partitions.map(part => part.timeZone))],
      through: partitions.map(part => part.date).sort().at(-1),
    }])),
    signals: {
      growingImpressions: pages.filter(page =>
        page.previous28.impressions.value >= 100 && page.impressionTrend?.relative >= 0.25 &&
        page.impressionTrend.absolute >= 50).sort((a, b) => b.impressionTrend.absolute - a.impressionTrend.absolute)
        .map(page => ({ url: page.url, ...page.impressionTrend })),
      exposedWithoutClicks: pages.filter(page => page.views28.pageviews.value >= 100 &&
        page.affiliate28.ctaImpressions.value >= 100 && page.affiliate28.affiliateClicks.value === 0)
        .map(page => page.url),
      ...querySignals(series("gsc-query-page"), shift(asOf, -27), asOf),
    },
  };
}
