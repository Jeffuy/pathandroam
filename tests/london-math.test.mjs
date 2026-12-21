import assert from "node:assert/strict";
import test from "node:test";

test("Harry Potter Studio Tour London official 2026 and 2027 GBP math is reproducible", () => {
  const adult2026 = 58.5;
  const adult2027 = 61.0;
  const child2026 = 47.0;
  const child2027 = 48.0;
  const family2026 = 188.0;
  const family2027 = 192.0;

  // Family ticket savings vs 2 adults + 2 children individually
  const indFamily2026 = 2 * adult2026 + 2 * child2026;
  const indFamily2027 = 2 * adult2027 + 2 * child2027;
  assert.equal(indFamily2026, 211.0);
  assert.equal(indFamily2027, 218.0);
  assert.equal(indFamily2026 - family2026, 23.0);
  assert.equal(indFamily2027 - family2027, 26.0);

  // Independent adult total with ~£15 off-peak Euston-Watford Junction return + £0 shuttle
  const trainReturnAdult = 15.0;
  assert.equal(adult2026 + trainReturnAdult, 73.5);
  assert.equal(adult2027 + trainReturnAdult, 76.0);
});

test("Windsor, Stonehenge and Bath independent 2026-2027 official entry totals match", () => {
  const windsor2026 = 32.0;
  const windsor2027 = 33.0;
  const stonehengeLow = 25.0;
  const stonehengeHigh = 31.5;
  const romanBathsWeekday = 23.5;
  const romanBathsWeekend = 26.5;

  assert.equal(Number((windsor2026 + stonehengeLow + romanBathsWeekday).toFixed(2)), 80.5);
  assert.equal(Number((windsor2027 + stonehengeHigh + romanBathsWeekend).toFixed(2)), 91.0);
});

test("Westminster Abbey, St Paul's Cathedral, Tower of London and Tower Bridge GBP baselines match", () => {
  const westminsterAbbey = 32.0;
  const stPauls = 27.0;
  const towerOfLondon = 38.0;
  const towerBridge = 18.0;

  assert.equal(westminsterAbbey - stPauls, 5.0);
  assert.equal(westminsterAbbey + stPauls, 59.0);
  assert.equal(towerOfLondon + towerBridge, 56.0);
});
