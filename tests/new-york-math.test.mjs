import test from "node:test";
import assert from "node:assert/strict";

const round2 = (n) => Math.round(n * 100) / 100;

test("New York City passes vs official individual tickets (2026-2027 USD math)", () => {
  const tax = 1.08875;

  // Taxable commercial attractions (base + 8.875% NYC sales tax)
  const esbAdult = round2(46 * tax); // 50.08
  const esbChild = round2(40 * tax); // 43.55
  const totrAdult = round2(44 * tax); // 47.91
  const totrChild = round2(38 * tax); // 41.37
  const owoAdult = round2(47 * tax); // 51.17
  const edgeAdvanceAdult = round2(34 * tax + 2); // 39.02
  const circleLineAdult = round2(44 * tax); // 47.91
  const circleLineChild = round2(37 * tax); // 40.28

  assert.equal(esbAdult, 50.08);
  assert.equal(esbChild, 43.55);
  assert.equal(totrAdult, 47.91);
  assert.equal(totrChild, 41.37);
  assert.equal(owoAdult, 51.17);
  assert.equal(edgeAdvanceAdult, 39.02);
  assert.equal(circleLineAdult, 47.91);
  assert.equal(circleLineChild, 40.28);

  // Tax-exempt non-profit museums & NPS ferry
  const statueAdult = 26;
  const museum911Adult = 33;
  const museum911Child = 21;
  const amnhGenAdult = 37;
  const amnh1ExAdult = 43;
  const amnh1ExChild = 27;
  const metAdult = 30;
  const momaAdult = 30;
  const guggAdult = 30;

  // OMNY subway fares ($3/ride, $35 7-day cap)
  const omnyRide = 3;
  const omnyCap = 35;

  // Passes
  const cityPassAdult = 149;
  const cityPassChild = 129;
  const c3Adult = 109;
  const explorer3Adult = 119;
  const explorer7Adult = 229;
  const allInc2Day = 219;
  const allInc3Day = 269;
  const allInc5Day = 359;

  // Scenario 1: 2-day first-time visit (ESB + Statue of Liberty + 9/11 Museum + 6 OMNY rides)
  const s1Attr = round2(esbAdult + statueAdult + museum911Adult);
  assert.equal(s1Attr, 109.08);
  const s1Ind = round2(s1Attr + 6 * omnyRide);
  assert.equal(s1Ind, 127.08);
  const s1C3 = round2(c3Adult + 6 * omnyRide);
  assert.equal(s1C3, 127.0);
  assert.equal(round2(s1Ind - s1C3), 0.08);
  const s1AllInc2 = round2(allInc2Day + 6 * omnyRide);
  assert.equal(s1AllInc2, 237.0);
  assert.equal(round2(s1AllInc2 - s1Ind), 109.92);

  // Scenario 2: 3-day classic landmarks (5 CityPASS sights + 9 OMNY rides)
  const s2Attr = round2(esbAdult + amnh1ExAdult + totrAdult + museum911Adult + circleLineAdult);
  assert.equal(s2Attr, 221.9);
  const s2Ind = round2(s2Attr + 9 * omnyRide);
  assert.equal(s2Ind, 248.9);
  const s2CityPass = round2(cityPassAdult + 9 * omnyRide);
  assert.equal(s2CityPass, 176.0);
  assert.equal(round2(s2Ind - s2CityPass), 72.9);
  const s2AllInc3 = round2(allInc3Day + 9 * omnyRide);
  assert.equal(s2AllInc3, 296.0);
  assert.equal(round2(s2AllInc3 - s2Ind), 47.1);

  // Scenario 3: 5-day full-city (7 attractions + OMNY 7-day cap)
  const s3Attr = round2(esbAdult + totrAdult + owoAdult + statueAdult + museum911Adult + amnhGenAdult + momaAdult);
  assert.equal(s3Attr, 275.16);
  const s3Ind = round2(s3Attr + omnyCap);
  assert.equal(s3Ind, 310.16);
  const s3Exp7 = round2(explorer7Adult + omnyCap);
  assert.equal(s3Exp7, 264.0);
  assert.equal(round2(s3Ind - s3Exp7), 46.16);
  const s3AllInc5 = round2(allInc5Day + omnyCap);
  assert.equal(s3AllInc5, 394.0);
  assert.equal(round2(s3AllInc5 - s3Ind), 83.84);

  // Scenario 4: Museum-focused traveller (Met + MoMA + Guggenheim + AMNH + 8 OMNY rides)
  const s4Attr = round2(metAdult + momaAdult + guggAdult + amnhGenAdult);
  assert.equal(s4Attr, 127.0);
  const s4Ind = round2(s4Attr + 8 * omnyRide);
  assert.equal(s4Ind, 151.0);
  const s4Exp3PlusMet = round2(explorer3Adult + metAdult + 8 * omnyRide);
  assert.equal(s4Exp3PlusMet, 173.0);
  assert.equal(round2(s4Exp3PlusMet - s4Ind), 22.0);

  // Scenario 5: Decks & cruises fan (ESB + Top of the Rock + Circle Line + 6 OMNY rides)
  const s5Attr = round2(esbAdult + totrAdult + circleLineAdult);
  assert.equal(s5Attr, 145.9);
  const s5Ind = round2(s5Attr + 6 * omnyRide);
  assert.equal(s5Ind, 163.9);
  const s5C3 = round2(c3Adult + 6 * omnyRide);
  assert.equal(s5C3, 127.0);
  assert.equal(round2(s5Ind - s5C3), 36.9);
  const s5Exp3 = round2(explorer3Adult + 6 * omnyRide);
  assert.equal(s5Exp3, 137.0);
  assert.equal(round2(s5Ind - s5Exp3), 26.9);

  // Scenario 6: Family of 4 (2 adults + 2 children ages 8 & 10, 5 CityPASS sights + 36 OMNY rides)
  const s6ChildAttr = round2(esbChild + amnh1ExChild + totrChild + museum911Child + circleLineChild);
  assert.equal(s6ChildAttr, 173.2);
  const s6IndAttr = round2(s2Attr * 2 + s6ChildAttr * 2);
  assert.equal(s6IndAttr, 790.2);
  const s6Ind = round2(s6IndAttr + 36 * omnyRide);
  assert.equal(s6Ind, 898.2);
  const s6CityPassAttr = round2(cityPassAdult * 2 + cityPassChild * 2);
  assert.equal(s6CityPassAttr, 556.0);
  const s6CityPass = round2(s6CityPassAttr + 36 * omnyRide);
  assert.equal(s6CityPass, 664.0);
  assert.equal(round2(s6Ind - s6CityPass), 234.2);

  // Scenario 7: Slow walker / low-attraction budget (The Met + Edge Advance Saver + 10 OMNY rides)
  const s7Attr = round2(metAdult + edgeAdvanceAdult);
  assert.equal(s7Attr, 69.02);
  const s7Ind = round2(s7Attr + 10 * omnyRide);
  assert.equal(s7Ind, 99.02);
});
