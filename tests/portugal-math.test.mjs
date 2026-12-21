import test from "node:test";
import assert from "node:assert/strict";

test("Sintra independent solo, couple and family-of-4 Euro math", () => {
  const navegante = 0.5;
  const rossioReturn = 2.55 * 2; // 5.10
  const bus24h = 13.5;
  const penaAdult = 20;
  const regaleiraAdult = 20;

  const solo = +(navegante + rossioReturn + bus24h + penaAdult + regaleiraAdult).toFixed(2);
  assert.equal(solo, 59.1);
  assert.equal(+(solo * 2).toFixed(2), 118.2);

  // Family of 4 (2 adults + 2 youths 6-17)
  const familyRail = +(4 * (navegante + rossioReturn)).toFixed(2); // 22.40
  const familyBus = +(4 * bus24h).toFixed(2); // 54.00
  const penaFamily = 65;
  const regaleiraFamily = 60;
  const familyTotal = +(familyRail + familyBus + penaFamily + regaleiraFamily).toFixed(2);
  assert.equal(familyTotal, 201.4);
});

test("Belém individual monuments vs. 24h Lisboa Card", () => {
  const jeronimos = 18;
  const belemTower = 15;
  const card24h = 31;
  assert.equal(jeronimos + belemTower, 33);
  assert.equal(jeronimos + belemTower - card24h, 2);
});

test("Lisboa Card 24h, 48h and 72h five-scenario math", () => {
  const navegante = 0.5;
  const carris24h = 7.25;
  const jeronimos = 18;
  const belemTower = 15;
  const coachMuseum = 15;
  const saoJorge = 17;
  const tileMuseum = 10;
  const sintraReturn = 5.1;

  // Scenario 1: 24h Belém focus
  const s1Ind = +(jeronimos + belemTower + coachMuseum + navegante + carris24h).toFixed(2);
  assert.equal(s1Ind, 55.75);
  assert.equal(+(s1Ind - 31).toFixed(2), 24.75);

  const s1MinInd = +(jeronimos + belemTower + navegante + carris24h).toFixed(2);
  assert.equal(s1MinInd, 40.75);
  assert.equal(+(s1MinInd - 31).toFixed(2), 9.75);

  // Scenario 2: 48h Classic Lisbon
  const s2Ind = +(jeronimos + belemTower + saoJorge + tileMuseum + navegante + 2 * carris24h).toFixed(2);
  assert.equal(s2Ind, 75.0);
  assert.equal(+(s2Ind - 51).toFixed(2), 24.0);

  // Scenario 3: 72h Lisbon + Sintra rail
  const s3Ind = +(jeronimos + belemTower + saoJorge + tileMuseum + navegante + 2 * carris24h + 3.7 + sintraReturn).toFixed(2);
  assert.equal(s3Ind, 83.8);
  assert.equal(+(s3Ind - 62).toFixed(2), 21.8);

  // Scenario 4: Slow walker (48h, 1 monument)
  const s4Ind = +(jeronimos + navegante + 4 * 1.85).toFixed(2);
  assert.equal(s4Ind, 25.9);
  assert.equal(+(51 - s4Ind).toFixed(2), 25.1);

  // Scenario 5: Couple (2 adults, 48h classic)
  assert.equal(+(s2Ind * 2 - 51 * 2).toFixed(2), 48.0);
});
