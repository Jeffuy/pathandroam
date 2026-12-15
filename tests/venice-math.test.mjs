import test from "node:test";
import assert from "node:assert/strict";

test("Venice ACTV vaporetto pass break-even calculations are reproducible", () => {
  const single75 = 9.5;
  const passes = {
    h24: 25,
    h48: 35,
    h72: 45,
    d7: 65,
  };

  // Break-even journey counts (separate 75-minute rides, excluding valid same-direction transfers)
  assert.equal(2 * single75 < passes.h24, true); // 19 < 25
  assert.equal(3 * single75 - passes.h24, 3.5); // 28.5 - 25 = 3.5 saving

  assert.equal(3 * single75 < passes.h48, true); // 28.5 < 35
  assert.equal(4 * single75 - passes.h48, 3.0); // 38 - 35 = 3.0 saving

  assert.equal(4 * single75 < passes.h72, true); // 38 < 45
  assert.equal(5 * single75 - passes.h72, 2.5); // 47.5 - 45 = 2.5 saving

  assert.equal(6 * single75 < passes.d7, true); // 57 < 65
  assert.equal(7 * single75 - passes.d7, 1.5); // 66.5 - 65 = 1.5 saving

  // Lagoon island day (Venice -> Murano -> Burano -> Torcello -> Venice = 4 separate rides)
  const islandDaySingle = 4 * single75;
  assert.equal(islandDaySingle, 38);
  assert.equal(islandDaySingle - passes.h24, 13);
});

test("Venice official municipal gondola per-person calculations are reproducible", () => {
  const dayBoat = 90; // 30 min, 09:00-19:00, max 5 passengers
  const nightBoat = 110; // 35 min, 19:00-04:00, max 5 passengers

  assert.equal(dayBoat / 1, 90);
  assert.equal(dayBoat / 2, 45);
  assert.equal(dayBoat / 4, 22.5);
  assert.equal(dayBoat / 5, 18);

  assert.equal(nightBoat / 1, 110);
  assert.equal(nightBoat / 2, 55);
  assert.equal(nightBoat / 5, 22);
});
