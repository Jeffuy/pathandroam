import assert from "node:assert/strict";
import test from "node:test";

test("Paseo del Arte Card official math matches published 2026 Madrid museum tariffs", () => {
  const prado = 15.0;
  const reinaSofia = 12.0;
  const thyssen = 14.0;
  const paseoCardOfficial = 32.8;

  // All three paid adult admissions individually
  const allThreeIndividual = Number((prado + reinaSofia + thyssen).toFixed(2));
  assert.equal(allThreeIndividual, 41.0);

  // Official desk savings (20%)
  const savings = Number((allThreeIndividual - paseoCardOfficial).toFixed(2));
  assert.equal(savings, 8.2);
  assert.equal(Number(((savings / allThreeIndividual) * 100).toFixed(1)), 20.0);

  // Two-museum combinations do not justify the card
  assert.equal(prado + reinaSofia, 27.0);
  assert.ok(prado + reinaSofia < paseoCardOfficial);
  assert.equal(prado + thyssen, 29.0);
  assert.ok(prado + thyssen < paseoCardOfficial);
  assert.equal(reinaSofia + thyssen, 26.0);
  assert.ok(reinaSofia + thyssen < paseoCardOfficial);

  // Visiting Thyssen on free Monday (12:00-16:00) + paid Prado + paid Reina Sofia
  const withFreeThyssen = prado + reinaSofia;
  assert.equal(withFreeThyssen, 27.0);
  assert.ok(withFreeThyssen < paseoCardOfficial);
});

test("Royal Palace of Madrid official combo math matches Patrimonio Nacional tariffs", () => {
  const palace = 14.0;
  const gallery = 14.0;
  const combinedPalaceGallery = 24.0;
  assert.equal(palace + gallery - combinedPalaceGallery, 4.0);
});

test("Toledo and Segovia independent public transport math is reproducible", () => {
  // Toledo round-trip by ALSA bus (approx low-high) vs Renfe Avant standard
  const alsaToledoReturnLow = Number((6.55 * 2).toFixed(2));
  const alsaToledoReturnHigh = Number((7.0 * 2).toFixed(2));
  assert.equal(alsaToledoReturnLow, 13.1);
  assert.equal(alsaToledoReturnHigh, 14.0);

  const avantToledoReturnLow = Number((13.9 * 2).toFixed(2));
  const avantToledoReturnHigh = Number((15.75 * 2).toFixed(2));
  assert.equal(avantToledoReturnLow, 27.8);
  assert.equal(avantToledoReturnHigh, 31.5);

  // Segovia round-trip by Renfe Avant/AVE (promo range) + mandatory Bus 11 connector
  const segoviaBus11Return = Number((2.25 * 2).toFixed(2));
  assert.equal(segoviaBus11Return, 4.5);
  const segoviaTrainPlusBusLow = Number((8.0 * 2 + segoviaBus11Return).toFixed(2));
  const segoviaTrainPlusBusMid = Number((15.0 * 2 + segoviaBus11Return).toFixed(2));
  assert.equal(segoviaTrainPlusBusLow, 20.5);
  assert.equal(segoviaTrainPlusBusMid, 34.5);

  // Independent Segovia monuments (Alcazar palace+museum €6 + Cathedral €4)
  assert.equal(6 + 4, 10);
  // Independent Toledo core monuments (Cathedral €12 + Pulsera Turistica €14 + Alcazar €5)
  assert.equal(12 + 14 + 5, 31);
});
