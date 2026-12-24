import test from "node:test";
import assert from "node:assert/strict";

const round2 = (n) => Math.round(n * 100) / 100;

test("Berlin WelcomeCard vs BVG individual tickets and Museum Island math (2026-2027 EUR)", () => {
  const bvg24hAB = 11.5;
  const bvg24hABC = 13.6;
  const wc48hAB = 28.5;
  const wc72hAB = 39.5;
  const wc72hMI_AB = 62.0;
  const wc72hMI_ABC = 67.0;
  const museumIslandDay = 24.0;
  const museumPass3Day = 32.0;

  // 2-day AB transit-only comparison
  const twoDayAB = round2(bvg24hAB * 2);
  assert.equal(twoDayAB, 23.0);
  assert.equal(round2(wc48hAB - twoDayAB), 5.5);

  // 2-day AB with 25% partner discounts on TV Tower (€20 -> €5 off) + 1h Spree cruise (€22 -> €5.50 off)
  const partnerDiscounts = round2(20 * 0.25 + 22 * 0.25);
  assert.equal(partnerDiscounts, 10.5);
  assert.equal(round2(partnerDiscounts - (wc48hAB - twoDayAB)), 5.0);

  // 3-day AB transit-only vs Classic WelcomeCard 72h AB
  const threeDayAB = round2(bvg24hAB * 3);
  assert.equal(threeDayAB, 34.5);
  assert.equal(round2(wc72hAB - threeDayAB), 5.0);

  // 3-day AB + Museum Island (1 day vs multi-day)
  const threeDayABPlus1DayMI = round2(threeDayAB + museumIslandDay);
  assert.equal(threeDayABPlus1DayMI, 58.5);
  assert.equal(round2(wc72hMI_AB - threeDayABPlus1DayMI), 3.5);
  const threeDayABPlus3DayPass = round2(threeDayAB + museumPass3Day);
  assert.equal(threeDayABPlus3DayPass, 66.5);
  assert.equal(round2(threeDayABPlus3DayPass - wc72hMI_AB), 4.5);

  // 3-day ABC (arrival + departure days ABC + middle day AB) + Museum Island
  const threeDayABCTransit = round2(bvg24hABC * 2 + bvg24hAB);
  assert.equal(threeDayABCTransit, 38.7);
  const threeDayABCPlus1DayMI = round2(threeDayABCTransit + museumIslandDay);
  assert.equal(threeDayABCPlus1DayMI, 62.7);
  assert.equal(round2(wc72hMI_ABC - threeDayABCPlus1DayMI), 4.3);
  const threeDayABCPlus3DayPass = round2(threeDayABCTransit + museumPass3Day);
  assert.equal(threeDayABCPlus3DayPass, 70.7);
  assert.equal(round2(threeDayABCPlus3DayPass - wc72hMI_ABC), 3.7);
});

test("Berlin Museum Island individual vs combined pass math", () => {
  const neues = 14;
  const alteNat = 16;
  const bode = 12;
  const altes = 12;
  const islandDay = 24;
  const museumPass3Day = 32;

  assert.equal(neues + alteNat, 30);
  assert.equal(neues + alteNat - islandDay, 6);
  assert.equal(altes + bode, 24);
  assert.equal(neues + alteNat + bode, 42);
  assert.equal(neues + alteNat + bode - islandDay, 18);
  assert.equal(neues + alteNat + bode + altes, 54);
  assert.equal(neues + alteNat + bode + altes - museumPass3Day, 22);
});

test("BER Airport to Berlin city centre solo, couple and family-of-4 EUR math", () => {
  const abcAdult = 5.2;
  const abcChild = 3.8;
  const taxiMin = 55;
  const taxiMax = 70;

  assert.equal(round2(taxiMin - abcAdult), 49.8);
  assert.equal(round2(taxiMax - abcAdult), 64.8);
  assert.equal(round2(abcAdult * 2), 10.4);
  assert.equal(round2(taxiMin - abcAdult * 2), 44.6);
  const family4 = round2(abcAdult * 2 + abcChild * 2);
  assert.equal(family4, 18.0);
  assert.equal(round2(taxiMin - family4), 37.0);
  assert.equal(round2(abcAdult * 4), 20.8);
});
