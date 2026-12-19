import assert from "node:assert/strict";
import test from "node:test";

test("Dublin Airport to Galway reproducible per-passenger totals match published tables", () => {
  const coachLow = 24;
  const coachHigh = 27;
  const busAddon = 8;
  const busSeparate = 9;
  const railLow = 13.99;

  for (const [pax, expectedCoach, expectedRailAddon, expectedRailSep] of [
    [1, [24, 27], 21.99, 22.99],
    [2, [48, 54], 43.98, 45.98],
    [4, [96, 108], 87.96, 91.96],
  ]) {
    assert.deepEqual([pax * coachLow, pax * coachHigh], expectedCoach);
    assert.equal(Number((pax * (busAddon + railLow)).toFixed(2)), expectedRailAddon);
    assert.equal(Number((pax * (busSeparate + railLow)).toFixed(2)), expectedRailSep);
  }
});

test("Dublin Airport to Limerick reproducible per-passenger totals match published tables", () => {
  const coachLow = 20;
  const coachHigh = 28;
  const busAddon = 8;
  const busSeparate = 9;
  const railLow = 14.99;

  for (const [pax, expectedCoach, expectedRailAddon, expectedRailSep] of [
    [1, [20, 28], 22.99, 23.99],
    [2, [40, 56], 45.98, 47.98],
    [4, [80, 112], 91.96, 95.96],
  ]) {
    assert.deepEqual([pax * coachLow, pax * coachHigh], expectedCoach);
    assert.equal(Number((pax * (busAddon + railLow)).toFixed(2)), expectedRailAddon);
    assert.equal(Number((pax * (busSeparate + railLow)).toFixed(2)), expectedRailSep);
  }
});

test("Dublin Airport to City Centre reproducible per-passenger totals match published table", () => {
  const leapBus = 2;
  const expressCoach = 9;
  for (const [pax, expectedLeap, expectedExpress] of [
    [1, 2, 9],
    [2, 4, 18],
    [4, 8, 36],
  ]) {
    assert.equal(pax * leapBus, expectedLeap);
    assert.equal(pax * expressCoach, expectedExpress);
  }
});
