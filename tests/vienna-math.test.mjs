import test from "node:test";
import assert from "node:assert/strict";

const round2 = (n) => Math.round(n * 100) / 100;

test("Vienna Airport (VIE) to city centre solo, couple and family-of-4 EUR math", () => {
  const railjetAdult = 5.5;
  const railjetChild = 2.8;
  const catAdult = 14.9;
  const airportBusFamily = 27.0;
  const taxiMin = 38.0;
  const taxiMax = 50.0;

  // Solo
  assert.equal(round2(catAdult - railjetAdult), 9.4);
  assert.equal(round2(taxiMin - railjetAdult), 32.5);
  assert.equal(round2(taxiMax - railjetAdult), 44.5);

  // Couple (2 adults)
  const coupleRail = round2(railjetAdult * 2);
  const coupleCat = round2(catAdult * 2);
  assert.equal(coupleRail, 11.0);
  assert.equal(coupleCat, 29.8);
  assert.equal(round2(coupleCat - coupleRail), 18.8);
  assert.equal(round2(taxiMin - coupleRail), 27.0);

  // Family of 4 (2 adults + 2 children ages 8 & 10)
  const famRail = round2(railjetAdult * 2 + railjetChild * 2);
  assert.equal(famRail, 16.6);
  // CAT kids under 15 free -> 2 * 14.90 = 29.80
  assert.equal(round2(coupleCat - famRail), 13.2);
  assert.equal(round2(airportBusFamily - famRail), 10.4);
  assert.equal(round2(taxiMin - famRail), 21.4);
});

test("Vienna City Card vs Wiener Linien 2-day and 3-day EUR math", () => {
  const wl24h = 10.2;
  const wl7DayDigital = 25.2;
  const vcc48h = 32.9;
  const vcc72h = 40.9;
  const sisiPassFull = 69.0;
  const sisiPassVcc = 56.5;

  // 2-day comparison
  const twoDayWl = round2(wl24h * 2);
  assert.equal(twoDayWl, 20.4);
  const twoDayPremium = round2(vcc48h - twoDayWl);
  assert.equal(twoDayPremium, 12.5);
  const sisiDiscount = round2(sisiPassFull - sisiPassVcc);
  assert.equal(sisiDiscount, 12.5);
  assert.equal(round2(sisiDiscount - twoDayPremium), 0.0);

  // 3-day comparison (7-day digital beats 3 x 24h)
  const threeDay24h = round2(wl24h * 3);
  assert.equal(threeDay24h, 30.6);
  assert.equal(round2(threeDay24h - wl7DayDigital), 5.4);
  const threeDayPremium = round2(vcc72h - wl7DayDigital);
  assert.equal(threeDayPremium, 15.7);
  assert.equal(round2(threeDayPremium - sisiDiscount), 3.2);
});

test("Vienna art museums and Belvedere combo EUR math", () => {
  const upperBelvedere = 23.0;
  const lowerBelvedere = 20.0;
  const belvedereCombo = 32.0;
  const khmOnline = 22.0;
  const albertinaOnline = 20.9;

  assert.equal(round2(upperBelvedere + lowerBelvedere - belvedereCombo), 11.0);
  assert.equal(round2(upperBelvedere + khmOnline + albertinaOnline), 65.9);
});
