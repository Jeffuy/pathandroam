import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { canonical, dateKey, origin, readJson, readOptional, withLock, writeJson } from "./data.mjs";

const stateOf = { processing: "pending", paid: "confirmed", confirmed: "confirmed", canceled: "cancelled", cancelled: "cancelled" };
const identifier = value => {
  assert.ok(typeof value === "string" || Number.isSafeInteger(value), "Missing provider identifier");
  assert.match(String(value), /^[a-z0-9._:-]{1,160}$/i, "Unexpected provider identifier");
  return String(value);
};
function decimal(value) {
  if (value === undefined || value === null || value === "") return null;
  assert.equal(typeof value, "string", "Preserve money as exact decimal strings");
  assert.match(value, /^-?\d{1,20}(?:\.\d{1,20})?$/, "Invalid decimal amount");
  return value;
}
export function decimalSum(values) {
  if (!values.length || values.includes(null)) return null;
  const scale = Math.max(...values.map(value => value.split(".")[1]?.length || 0));
  const amount = values.reduce((total, value) => {
    const [whole, fraction = ""] = value.replace(/^-/, "").split(".");
    const units = BigInt(whole + fraction.padEnd(scale, "0"));
    return total + (value.startsWith("-") ? -units : units);
  }, 0n);
  const digits = (amount < 0n ? -amount : amount).toString().padStart(scale + 1, "0");
  return (amount < 0n ? "-" : "") + (scale ? digits.slice(0, -scale) + "." + digits.slice(-scale) : digits);
}
const isFilter = (filters, field, op, value) => filters.some(filter =>
  filter.field === field && filter.op === op && String(filter.value) === String(value));

export function normalizeActions(input) {
  assert.equal(input.site, origin);
  assert.equal(typeof input.synthetic, "boolean");
  assert.ok(["verified-project", "mapped-only"].includes(input.scope), "Declare and verify project isolation");
  const campaignId = identifier(input.campaignId);
  const currency = input.currency;
  assert.match(currency, /^[A-Z]{3}$/);
  assert.ok(input.sourceTimeZone, "Provider source timezone is needed for revision ordering");
  new Intl.DateTimeFormat("en", { timeZone: input.sourceTimeZone });
  const mappings = new Map();
  for (const match of input.verifiedMappings || []) {
    const id = identifier(match.subId);
    assert.ok(!mappings.has(id), "Ambiguous campaign/SubID mapping");
    assert.ok(match.evidence?.trim(), "Record how the mapping was verified");
    mappings.set(id, { url: canonical(match.url), affiliateKey: match.affiliateKey ? identifier(match.affiliateKey) : null,
      evidence: match.evidence });
  }
  const pages = [...input.pages].sort((a, b) => a.offset - b.offset);
  assert.ok(pages.length, "Provide every response page, including a confirmed empty response");
  const expected = pages[0].total_rows;
  assert.ok(Number.isSafeInteger(expected) && expected >= 0);
  const filterSignature = JSON.stringify(pages[0].filters);
  let offset = 0;
  let unmappedExcluded = 0;
  const actions = [];
  const seen = new Set();
  for (const page of pages) {
    assert.equal(page.total_rows, expected, "Response changed during pagination");
    assert.equal(JSON.stringify(page.filters), filterSignature, "Report filters changed during pagination");
    assert.ok(isFilter(page.filters, "campaign_id", "eq", campaignId), "Wrong or missing campaign filter");
    assert.equal(page.offset, offset, "Report pagination gap");
    assert.ok(page.results.length > 0 || expected === 0, "Empty intermediate page");
    offset += page.results.length;
    for (const row of page.results) {
      const id = identifier(row.action_id);
      assert.ok(!seen.has(id), "Duplicate action in one source extract");
      seen.add(id);
      const subId = row.sub_id ? String(row.sub_id) : null;
      const match = mappings.get(subId);
      if (input.scope === "mapped-only" && !match) {
        unmappedExcluded++;
        continue;
      }
      const updatedAt = String(row.updated_at || "").replace("T", " ");
      assert.match(updatedAt, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
      dateKey(updatedAt.slice(0, 10));
      const state = String(row.state || "").toLowerCase();
      actions.push({
        campaignId, id, actionType: row.action_type || null, state, status: Object.hasOwn(stateOf, state) ? stateOf[state] : "unknown",
        actionDate: dateKey(row.date), createdAt: row.created_at || null, updatedAt,
        timeZone: input.sourceTimeZone, currency,
        bookingAmount: decimal(row["price_" + currency.toLowerCase()]),
        pendingCommission: decimal(row["processing_profit_" + currency.toLowerCase()]),
        confirmedCommission: decimal(row["paid_profit_" + currency.toLowerCase()]),
        subId, attribution: match || null,
        providerProductId: row.product_id ? identifier(row.product_id) : null,
      });
    }
  }
  assert.equal(offset, expected, "Incomplete provider export");
  return { actions, unmappedExcluded };
}

export async function importActions(directory, input) {
  const { actions, unmappedExcluded } = normalizeActions(input);
  return withLock(directory, async () => {
    const file = path.join(directory, "travelpayouts.json");
    const modeFile = path.join(directory, "mode.json");
    const mode = await readOptional(modeFile);
    const old = await readOptional(file);
    assert.ok((!mode || mode.synthetic === input.synthetic) && (!old || old.synthetic === input.synthetic),
      "Synthetic and production archives are separate");
    const revisions = new Map((old?.revisions || []).map(action => [revisionKey(action), action]));
    const count = revisions.size;
    for (const action of actions) {
      const key = revisionKey(action);
      const previous = revisions.get(key);
      if (previous) {
        const { attribution: oldAttribution, ...oldAction } = previous;
        const { attribution: currentAttribution, ...currentAction } = action;
        assert.deepEqual(oldAction, currentAction, "Conflicting provider revision or currency lane");
        assert.ok(!oldAttribution || !currentAttribution || oldAttribution.url === currentAttribution.url &&
          oldAttribution.affiliateKey === currentAttribution.affiliateKey, "Conflicting verified attribution");
        if (!oldAttribution && currentAttribution) revisions.set(key, action);
      } else {
        revisions.set(key, action);
      }
    }
    if (!mode) await writeJson(modeFile, { synthetic: input.synthetic });
    if (!old || JSON.stringify(old.revisions) !== JSON.stringify([...revisions.values()])) {
      await writeJson(file, { synthetic: input.synthetic, revisions: [...revisions.values()] });
    }
    return { synthetic: input.synthetic, appended: revisions.size - count, unmappedExcluded };
  });
}
function revisionKey(action) {
  return JSON.stringify([action.campaignId, action.id, action.currency, action.updatedAt]);
}

export function revenueReport(ledger, from, to) {
  dateKey(from);
  assert.ok(dateKey(to) >= from, "Invalid booking date window");
  const latest = new Map();
  for (const row of ledger.revisions) {
    const key = JSON.stringify([row.campaignId, row.id, row.currency]);
    if (!latest.has(key) || latest.get(key).updatedAt < row.updatedAt) latest.set(key, row);
  }
  const inWindow = [...latest.values()].filter(row => row.actionDate >= from && row.actionDate <= to);
  const bookings = inWindow.filter(row => row.actionType === "booking");
  const summarize = (rows, key) => [...Map.groupBy(rows, key)].map(([group, values]) => {
    const [campaignId, currency, url, productKey] = JSON.parse(group);
    const inState = state => values.filter(row => row.status === state);
    const dates = state => inState(state).length;
    return {
      campaignId, currency, url, productKey, bookingsObserved: values.length,
      pendingObserved: dates("pending"), confirmedObserved: dates("confirmed"), cancelledObserved: dates("cancelled"),
      unknownStatusObserved: dates("unknown"),
      bookingAmountObserved: decimalSum(values.map(row => row.bookingAmount)),
      pendingCommission: decimalSum(inState("pending").map(row => row.pendingCommission)),
      confirmedCommission: decimalSum(inState("confirmed").map(row => row.confirmedCommission)),
      disbursedCommission: null, confirmedAt: null, disbursedAt: null,
    };
  });
  const dimensions = row => [row.campaignId, row.currency];
  return { synthetic: ledger.synthetic, from, to, otherOrUnknownActions: inWindow.length - bookings.length,
    byProgram: summarize(bookings, row => JSON.stringify(dimensions(row))),
    byAttributedPage: summarize(bookings.filter(row => row.attribution), row => JSON.stringify(
      [...dimensions(row), row.attribution.url, row.attribution.affiliateKey])),
    bookingsWithoutPageAttribution: bookings.filter(row => !row.attribution).length,
    payoutCoverage: null };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, directory, first, second] = process.argv.slice(2);
  assert.ok(directory && first, "Usage: travelpayouts.mjs import DIR FILE | report DIR FROM TO");
  const result = command === "import" ? await importActions(directory, await readJson(first))
    : command === "report" ? revenueReport(await readJson(path.join(directory, "travelpayouts.json")), first, second)
      : (() => { throw new Error("Unknown Travelpayouts command"); })();
  console.log(JSON.stringify(result, null, 2));
}
