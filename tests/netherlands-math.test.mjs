import test from "node:test";
import assert from "node:assert/strict";

test("Amsterdam 2027 I amsterdam City Card vs individual tickets five-scenario math", () => {
  const rijks2027 = 26.5;
  const vanGogh2027 = 26.0;
  const stedelijk = 22.5;
  const rembrandtHouse = 21.5;
  const maritime = 18.5;
  const attic = 17.5;
  const canalCruise = 20.0;
  const gvb48h = 17.0;
  const gvb72h = 23.0;

  // Scenario 1: 48h First-timer (Rijks + Stedelijk + Cruise + GVB 48h)
  const s1Ind = +(rijks2027 + stedelijk + canalCruise + gvb48h).toFixed(2);
  assert.equal(s1Ind, 86.0);
  assert.equal(+(94.0 - s1Ind).toFixed(2), 8.0); // overpays €8

  // Scenario 2: 72h Culture-heavy
  const s2Ind = +(rijks2027 + stedelijk + rembrandtHouse + maritime + canalCruise + gvb72h).toFixed(2);
  assert.equal(s2Ind, 132.0);
  assert.equal(+(s2Ind - 115.0).toFixed(2), 17.0); // saves €17

  // Scenario 3: Heavy GVB tram user, 1 museum
  const s3Ind = +(rijks2027 + gvb48h).toFixed(2);
  assert.equal(s3Ind, 43.5);
  assert.equal(+(94.0 - s3Ind).toFixed(2), 50.5); // overpays €50.50

  // Scenario 4: Van Gogh + Rijksmuseum focus
  const s4Ind = +(vanGogh2027 + rijks2027 + canalCruise + gvb48h).toFixed(2);
  assert.equal(s4Ind, 89.5);
  const s4PassPlusVG = +(94.0 + vanGogh2027).toFixed(2);
  assert.equal(s4PassPlusVG, 120.0);
  assert.equal(+(s4PassPlusVG - s4Ind).toFixed(2), 30.5); // overpays €30.50

  // Scenario 5: Couple (2 adults, 72h culture-heavy)
  assert.equal(+(s2Ind * 2 - 115.0 * 2).toFixed(2), 34.0);

  // Temporary Museumkaart (€75, up to 5 visits)
  const fiveMuseums = +(rijks2027 + vanGogh2027 + stedelijk + rembrandtHouse + attic).toFixed(2);
  assert.equal(fiveMuseums, 114.0);
  assert.equal(+(fiveMuseums - 75.0).toFixed(2), 39.0);
});
