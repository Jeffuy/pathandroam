import assert from "node:assert/strict";
import { test } from "node:test";
import { deduplicate, makeProduct, publicUrl, validate } from "../scripts/affiliates/catalog.mjs";
import { csv, makePanel } from "../scripts/affiliates/deliver.mjs";
import { convertBatch, generate } from "../scripts/affiliates/travelpayouts.mjs";

const synthetic = {
  programs: { "Synthetic Travel": { domains: ["synthetic.example"], api: "check" } },
  publications: [{ id: "synthetic-guide", title: "Synthetic Guide" }],
};
const auth = { trs: 100, marker: 200, token: "synthetic-only-token" };

function record(id, overrides = {}) {
  const originalUrl = "https://synthetic.example/activity/" + id;
  return makeProduct({
    provider: "Synthetic Travel", productId: String(id), productName: "Synthetic Product " + id,
    country: "Synthetic Country", city: "Synthetic City", origin: "Synthetic Origin",
    destination: "Synthetic Destination", category: "day-trip", originalUrl, source: originalUrl,
    researchedAt: "2026-12-11", ...overrides,
  }, synthetic.programs);
}

function success(item) {
  return { url: item.originalUrl, code: "success", partner_url: "https://synthetic-affiliate.example/a?special=%2B&z=2" };
}

function apiRows(links, result = {}) {
  return Response.json({ code: "success", status: 200, result: { trs: auth.trs, marker: auth.marker, shorten: true, links, ...result } });
}

test("per-product evidence preserves response bytes, checks scope, and ignores order", async () => {
  const rows = [record(1), record(2), record(3), record(4), record(5), record(6)];
  const request = async (endpoint, options) => {
    assert.equal(endpoint, "https://api.travelpayouts.com/links/v1/create");
    assert.equal(options.method, "POST");
    assert.equal(options.redirect, "error");
    assert.equal(options.headers["X-Access-Token"], auth.token);
    assert.deepEqual(JSON.parse(options.body), {
      marker: auth.marker, trs: auth.trs, shorten: true,
      links: rows.map(item => ({ url: item.originalUrl, sub_id: item.subId })),
    });
    return apiRows([
      success(rows[5]), { url: rows[4].originalUrl, code: "success", partner_url: "javascript:alert(0)" },
      success(rows[3]), success(rows[3]),
      { url: rows[2].originalUrl, code: "failed", message: "trs is not subscribed for brand" }, success(rows[0]),
    ]);
  };
  const report = await convertBatch(rows, auth, { request });
  assert.deepEqual(report.outcomes.map(item => item.status), [
    "GENERATED", "FAILED", "PENDING_APPROVAL", "FAILED", "FAILED", "GENERATED",
  ]);
  assert.equal(report.outcomes[0].affiliateUrl, success(rows[0]).partner_url);
  assert.deepEqual(await convertBatch(rows, auth, { request: async () => apiRows([], { trs: 999 }) }), {
    problem: "invalid-or-mismatched-api-response",
  });
});

test("429 respects Retry-After, other temporary failures back off, and 401 is final", async () => {
  const row = record(1);
  const responses = [
    new Response(null, { status: 429, headers: { "Retry-After": "3" } }),
    new Response(null, { status: 503 }),
    apiRows([success(row)]),
  ];
  const delays = [];
  const result = await convertBatch([row], auth, {
    request: async () => responses.shift(),
    wait: async delay => delays.push(delay),
  });
  assert.deepEqual(delays, [3000, 3000]);
  assert.equal(result.outcomes[0].status, "GENERATED");
  assert.deepEqual(await convertBatch([row], auth, {
    request: async () => new Response(null, { status: 401 }),
    wait: assert.fail,
  }), { problem: "http-401" });
});

test("batch checkpoints include all accepted rows before a pause and resume skips accepted rows", async () => {
  const rows = Array.from({ length: 13 }, (_, index) => record(index + 1));
  const order = [];
  let paused = false;
  const options = {
    auth, paused: () => paused,
    request: async (_, { body }) => {
      const links = JSON.parse(body).links;
      order.push(links.length);
      return apiRows(links.map(link => success({ originalUrl: link.url })));
    },
    checkpoint: async batch => {
      assert.equal(batch.filter(item => item.status === "GENERATED").length, batch.length);
      paused = true;
    },
    wait: async () => {},
  };
  assert.equal((await generate(rows, options)).stopped, "paused");
  assert.equal(rows.filter(row => row.affiliateUrl).length, 10);
  paused = false;
  await generate(rows.filter(row => !row.affiliateUrl), options);
  assert.deepEqual(order, [10, 3]);
  validate(rows, synthetic);
});

test("a documented project rejection blocks the remaining provider rows without claiming individual attempts", async () => {
  const rows = Array.from({ length: 13 }, (_, index) => record(index + 1));
  const checkpoints = [];
  const result = await generate(rows, {
    auth,
    paused: () => false,
    request: async (_, { body }) => apiRows(JSON.parse(body).links.map(link => ({
      url: link.url, code: "failed", message: "trs is not subscribed for brand",
    }))),
    checkpoint: async batch => checkpoints.push(batch.length),
  });
  assert.equal(result.attempted, 10);
  assert.deepEqual(checkpoints, [13]);
  assert.ok(rows.every(row => row.status === "PENDING_APPROVAL"));
  assert.equal(rows[12].attemptedAt, undefined);
});

test("deduplication reuses the known product, rejects mixed origins and rejects tracked originals", () => {
  const existing = record(1);
  const incoming = record(1, { originalUrl: "https://synthetic.example/alternate/1", relevantPublications: ["synthetic-guide"] });
  const result = deduplicate([existing], [incoming]);
  assert.equal(result.reused, 1);
  assert.deepEqual(result.result[0].relevantPublications, ["synthetic-guide"]);
  assert.throws(() => deduplicate([existing], [record(1, { origin: "Another Origin" })]), /different origins/);
  for (const url of [
    "https://synthetic.example/?partner=someone", "https://synthetic.example/?utm_source=affiliate",
    "https://synthetic.example.other.example/path", "https://synthetic.example@other.example/path",
    "https://synthetic.tpx.lv/short",
  ]) assert.equal(publicUrl(url, synthetic.programs[existing.provider].domains), null);
  assert.notEqual(record(1, { variant: "Family" }).affiliateKey, existing.affiliateKey);
});

test("panel safely embeds text and CSV shields formula values", async () => {
  const result = await makePanel([record(1, { productName: "</script><img src=x>" })], synthetic);
  assert.ok(result.includes("\\u003c/script>"));
  assert.ok(result.includes("default-src 'none'"));
  assert.ok(!result.includes("</script><img src=x>"));
  assert.ok(csv([record(1, { productName: '=HYPERLINK("https://synthetic.example/")' })]).includes(`"'=HYPERLINK(""https://synthetic.example/"")"`));
});
