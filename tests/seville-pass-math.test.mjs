import assert from "node:assert/strict";
import test from "node:test";

test("Seville official Alcázar and Cathedral baseline math matches 2026 published tariffs", () => {
  const alcazarGeneral = 15.5;
  const alcazarCuartoReal = 5.5;
  const cathedralOnline = 13.0;
  const cathedralBoxOffice = 14.0;
  const cathedralRooftopsOnline = 20.0;

  // Scenario 1: 2-day first visit (Alcázar general + Cathedral/Giralda online)
  const officialTwoMonuments = Number((alcazarGeneral + cathedralOnline).toFixed(2));
  assert.equal(officialTwoMonuments, 28.5);
  assert.equal(Number((alcazarGeneral + cathedralBoxOffice).toFixed(2)), 29.5);

  // With Cuarto Real Alto add-on
  assert.equal(Number((alcazarGeneral + alcazarCuartoReal).toFixed(2)), 21.0);

  // Cathedral Rooftops vs standard Cathedral online
  assert.equal(Number((cathedralRooftopsOnline - cathedralOnline).toFixed(2)), 7.0);

  // Compare against Tiqets digital bundles (approx 2026 list ranges)
  const superComboLow = 44.0;
  const sevillePassLow = 48.0;
  assert.equal(Number((superComboLow - officialTwoMonuments).toFixed(2)), 15.5);
  assert.equal(Number((sevillePassLow - officialTwoMonuments).toFixed(2)), 19.5);
});

test("Seville 3-day with flamenco and hop-on hop-off bus vs TUSSAM math is reproducible", () => {
  const officialTwoMonuments = 28.5;
  const flamencoShowLow = 25.0;
  const flamencoShowMid = 35.0;
  const highlightsPassLow = 85.0;

  const independentWithFlamencoLow = Number((officialTwoMonuments + flamencoShowLow).toFixed(2));
  const independentWithFlamencoMid = Number((officialTwoMonuments + flamencoShowMid).toFixed(2));
  assert.equal(independentWithFlamencoLow, 53.5);
  assert.equal(independentWithFlamencoMid, 63.5);
  assert.ok(independentWithFlamencoMid < highlightsPassLow);

  // Hop-on hop-off (~€25) + 2 official monuments (€28.50) vs The Seville Pass (~€48–€53)
  const hopOnHopOffApprox = 25.0;
  const separateWithHoho = Number((officialTwoMonuments + hopOnHopOffApprox).toFixed(2));
  assert.equal(separateWithHoho, 53.5);

  // TUSSAM urban transit (4 single rides at €1.40) vs Hop-on hop-off
  const tussamFourSingles = Number((4 * 1.4).toFixed(2));
  assert.equal(tussamFourSingles, 5.6);
  assert.ok(tussamFourSingles < hopOnHopOffApprox);
});

test("Córdoba day trip independent rail and monument baseline math is reproducible", () => {
  const mezquitaOfficial = 15.0;
  const renfeReturnLow = Number((11.0 * 2).toFixed(2));
  const renfeReturnMid = Number((20.0 * 2).toFixed(2));
  assert.equal(renfeReturnLow, 22.0);
  assert.equal(renfeReturnMid, 40.0);
  assert.equal(Number((renfeReturnLow + mezquitaOfficial).toFixed(2)), 37.0);
  assert.equal(Number((renfeReturnMid + mezquitaOfficial).toFixed(2)), 55.0);
});
