import assert from "node:assert/strict";
import test from "node:test";

test("Barcelona 2-day and 3-day Gaudí pass math matches published official baselines", () => {
  const sagrada = 33.8;
  const parkGuell = 18.0;
  const laPedrera = 29.0;
  const batlloSilverLow = 36.0;
  const batlloSilverHigh = 40.0;
  const tCasual = 13.6;
  const barcelonaCard48Online = 35.1;

  // Scenario 1: 2-day first visit
  const sagradaPlusPark = Number((sagrada + parkGuell).toFixed(2));
  assert.equal(sagradaPlusPark, 51.8);
  const individual2Day = Number((sagradaPlusPark + tCasual).toFixed(2));
  assert.equal(individual2Day, 65.4);
  const withBcnCard48 = Number((barcelonaCard48Online + sagradaPlusPark).toFixed(2));
  assert.equal(withBcnCard48, 86.9);
  assert.equal(Number((withBcnCard48 - individual2Day).toFixed(2)), 21.5);

  // Scenario 2: 3-day Gaudí architecture trip
  const gaudi4Low = Number((sagrada + parkGuell + laPedrera + batlloSilverLow).toFixed(2));
  const gaudi4High = Number((sagrada + parkGuell + laPedrera + batlloSilverHigh).toFixed(2));
  assert.equal(gaudi4Low, 116.8);
  assert.equal(gaudi4High, 120.8);
  assert.equal(Number((gaudi4Low + tCasual).toFixed(2)), 130.4);
  assert.equal(Number((gaudi4High + tCasual).toFixed(2)), 134.4);
});

test("Barcelona Articket and 3-day transit math match published comparisons", () => {
  const articket = 38.0;
  const fourMuseumsAvg = 4 * 13.0;
  assert.equal(fourMuseumsAvg - articket, 14.0);

  const tCasual = 13.6;
  const airportMetroReturn = 2 * 5.7;
  assert.equal(Number((tCasual + airportMetroReturn).toFixed(2)), 25.0);

  const tUsual = 23.8;
  const hola72Low = 25.94;
  assert.ok(tUsual < hola72Low);
});
