import test from "node:test";
import assert from "node:assert/strict";

test("Athens Pass vs official Hellenic Heritage individual tickets six-scenario math", () => {
  const acropolis = 30;
  const acropolisMuseum = 20;
  const ancientAgora = 20;
  const olympianZeus = 20;
  const romanAgora = 10;
  const oasa24h = 4.1;
  const athensPass = 106;
  const mythologyPass = 102;

  // Scenario 1: 1-day Acropolis + Museum
  const s1Ind = +(acropolis + acropolisMuseum + oasa24h).toFixed(2);
  assert.equal(s1Ind, 54.1);
  assert.equal(+(athensPass - s1Ind).toFixed(2), 51.9);

  // Scenario 2: 2-day Archaeology focus
  const s2Ind = +(acropolis + ancientAgora + olympianZeus + romanAgora + 2 * oasa24h).toFixed(2);
  assert.equal(s2Ind, 88.2);
  const s2Pass = +(mythologyPass + romanAgora + 2 * oasa24h).toFixed(2);
  assert.equal(s2Pass, 120.2);
  assert.equal(+(s2Pass - s2Ind).toFixed(2), 32.0);

  // Scenario 3: 3-day Full sights + Cape Sounion
  const s3Ind = acropolis + acropolisMuseum + 22 + 35;
  assert.equal(s3Ind, 107);
  assert.equal(s3Ind - athensPass, 1);

  // Scenario 4: Mythology focus (3 sites)
  const s4Ind = acropolis + ancientAgora + olympianZeus;
  assert.equal(s4Ind, 70);
  assert.equal(mythologyPass - s4Ind, 32);

  // Scenario 5: Couple (2 adults, 2-day Archaeology)
  assert.equal(+(s2Ind * 2).toFixed(2), 176.4);
  assert.equal(+(s2Pass * 2).toFixed(2), 240.4);
  assert.equal(+(s2Pass * 2 - s2Ind * 2).toFixed(2), 64.0);
});

test("Delphi independent KTEL Fokidas + official €20 ticket math", () => {
  const ktelMin = 36;
  const ktelMax = 44;
  const delphiTicket = 20;
  assert.equal(ktelMin + delphiTicket, 56);
  assert.equal(ktelMax + delphiTicket, 64);
  assert.equal((ktelMin + delphiTicket) * 2, 112);
  assert.equal((ktelMax + delphiTicket) * 2, 128);
});
