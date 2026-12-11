import { setTimeout as sleep } from "node:timers/promises";
import { secureUrl } from "./catalog.mjs";

const endpoint = "https://api.travelpayouts.com/links/v1/create";
const transient = new Set([408, 425, 429, 500, 502, 503, 504]);

export function credentials(env = process.env) {
  const values = {
    token: env.TRAVELPAYOUTS_API_TOKEN?.trim(),
    marker: Number(env.TRAVELPAYOUTS_MARKER),
    trs: Number(env.TRAVELPAYOUTS_PROJECT_ID),
  };
  if (!values.token || /\s/.test(values.token) ||
    ![values.marker, values.trs].every(value => Number.isSafeInteger(value) && value > 0)) {
    throw new Error("Missing or invalid Travelpayouts environment variables");
  }
  return values;
}

function classify(row, originalUrl, token) {
  if (row?.code === "success" && secureUrl(row.partner_url) &&
      row.partner_url !== originalUrl && !row.partner_url.includes(token)) {
    return { status: "GENERATED", generationResult: "api-success", affiliateUrl: row.partner_url };
  }
  if (row?.code === "failed" && /trs is not subscribed for brand/i.test(row.message ?? "")) {
    return { status: "PENDING_APPROVAL", generationResult: "project-not-subscribed" };
  }
  if (row?.code === "failed") return { status: "FAILED", generationResult: "provider-conversion-failed" };
  return { status: "FAILED", generationResult: "missing-or-invalid-link-result" };
}

export async function convertBatch(batch, auth, { request = fetch, wait = sleep } = {}) {
  if (!batch.length || batch.length > 10 || new Set(batch.map(item => item.originalUrl)).size !== batch.length) {
    throw new Error("The Links API requires 1–10 distinct original URLs per request");
  }
  const links = batch.map(item => ({
    url: item.originalUrl,
    ...(item.subId ? { sub_id: item.subId } : {}),
  }));
  const body = JSON.stringify({ marker: auth.marker, trs: auth.trs, shorten: true, links });
  let problem = "network-error";
  for (let attempt = 0; attempt < 4; attempt++) {
    let response;
    try {
      response = await request(endpoint, {
        method: "POST",
        headers: { "X-Access-Token": auth.token, "Content-Type": "application/json" },
        body, redirect: "error", signal: AbortSignal.timeout(20000),
      });
    } catch {
      problem = "network-error";
    }
    if (response?.ok) {
      const payload = await response.json().catch(() => null);
      const result = payload?.result;
      if (payload?.code !== "success" || payload.status !== 200 || Number(result?.trs) !== auth.trs ||
          Number(result?.marker) !== auth.marker || result?.shorten !== true || !Array.isArray(result.links)) {
        return { problem: "invalid-or-mismatched-api-response" };
      }
      const rows = Map.groupBy(result.links.filter(row => typeof row?.url === "string"), row => row.url);
      return {
        outcomes: batch.map(item => {
          const matched = rows.get(item.originalUrl);
          return classify(matched?.length === 1 ? matched[0] : null, item.originalUrl, auth.token);
        }),
      };
    }
    if (response) {
      problem = "http-" + response.status;
      if (!transient.has(response.status)) return { problem };
    }
    if (attempt === 3) break;
    const after = response?.headers.get("retry-after");
    const seconds = Number(after);
    const retryAfter = after ? (Number.isFinite(seconds) ? seconds * 1000 : Date.parse(after) - Date.now()) : 0;
    if (retryAfter > 60000) return { problem };
    await wait(Math.max(1500 * (2 ** attempt), retryAfter || 0));
  }
  return { problem };
}

export async function generate(records, options) {
  const outcomes = {};
  let attempted = 0;
  let previousBatch = false;
  const wait = options.wait || sleep;
  for (const [provider, items] of Map.groupBy(records, item => item.provider)) {
    // All batch responses are matched by original URL, so separate URL-identical variants.
    const queue = [...items];
    while (queue.length && !options.paused()) {
      if (previousBatch) await wait(1500);
      if (options.paused()) break;
      const urls = new Set();
      const batch = [];
      for (let pos = 0; pos < queue.length && batch.length < 10;) {
        if (urls.has(queue[pos].originalUrl)) {
          pos++;
          continue;
        }
        const [item] = queue.splice(pos, 1);
        urls.add(item.originalUrl);
        batch.push(item);
      }
      const { problem, outcomes: results } = await convertBatch(batch, options.auth, options);
      if (problem) return { attempted, outcomes, stopped: problem };
      previousBatch = true;
      attempted += batch.length;
      const timestamp = new Date().toISOString();
      batch.forEach((item, index) => {
        const outcome = results[index];
        Object.assign(item, outcome, {
          affiliateUrl: outcome.affiliateUrl ?? null,
          attemptedAt: timestamp,
          generatedAt: outcome.affiliateUrl ? timestamp : null,
        });
        outcomes[outcome.status] = (outcomes[outcome.status] || 0) + 1;
      });
      const disconnected = results.every(row => row.generationResult === "project-not-subscribed");
      if (disconnected) {
        for (const item of queue) {
          item.status = "PENDING_APPROVAL";
          item.generationResult = "brand-probe-not-subscribed";
        }
      }
      await options.checkpoint(disconnected ? [...batch, ...queue] : batch);
      options.onBatch?.({ provider, products: batch.length, successful: results.filter(row => row.affiliateUrl).length });
      if (disconnected) break;
    }
  }
  return { attempted, outcomes, stopped: options.paused() ? "paused" : null };
}
