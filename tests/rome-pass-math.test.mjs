import test from "node:test";
import assert from "node:assert/strict";
import { auditCopy } from "../scripts/editorial-voice-audit.mjs";

test("Rome tourist pass itinerary calculations are reproducible for 2026 and 2027 Vatican fares", () => {
  const fares = {
    colosseum24h: 18,
    colosseumRomaPassBookingFee: 2,
    vaticanOnline2026: 25,
    vaticanOnline2027: 27,
    pantheon: 7,
    castelSantAngelo: 18,
    borgheseWithFee: 18,
    borgheseBookingFee: 2,
    capitolineBase: 15,
    bit: 1.5,
    atac48h: 15,
    atac72h: 22,
    romaPass48h: 38,
    romaPass72h: 62.9,
    omnia72h: 149,
  };

  // Scenario 1: Classic 3-day first visit (Colosseum + Vatican + Pantheon + 6 BIT)
  const classicIndiv2026 = fares.colosseum24h + fares.vaticanOnline2026 + fares.pantheon + 6 * fares.bit;
  const classicIndiv2027 = fares.colosseum24h + fares.vaticanOnline2027 + fares.pantheon + 6 * fares.bit;
  const classicRomaPass72h2026 = fares.romaPass72h + fares.colosseumRomaPassBookingFee + fares.vaticanOnline2026 + fares.pantheon;
  const classicRomaPass72h2027 = fares.romaPass72h + fares.colosseumRomaPassBookingFee + fares.vaticanOnline2027 + fares.pantheon;
  const classicOmnia2026 = fares.omnia72h + fares.pantheon;

  assert.equal(classicIndiv2026, 59);
  assert.equal(classicIndiv2027, 61);
  assert.equal(Number(classicRomaPass72h2026.toFixed(2)), 96.9);
  assert.equal(Number(classicRomaPass72h2027.toFixed(2)), 98.9);
  assert.equal(Number((classicRomaPass72h2026 - classicIndiv2026).toFixed(2)), 37.9);
  assert.equal(classicOmnia2026 - classicIndiv2026, 97);
  assert.equal(classicOmnia2026 - classicIndiv2027, 95);

  // Scenario 2: 48-hour state-museum sprint + ATAC 48h (no Vatican)
  const sprint48Indiv = fares.colosseum24h + fares.castelSantAngelo + fares.borgheseWithFee + fares.atac48h;
  const sprint48BasePass = fares.romaPass48h + fares.colosseumRomaPassBookingFee;
  assert.equal(sprint48Indiv, 69);
  assert.equal(sprint48BasePass, 40);
  assert.equal(sprint48Indiv - sprint48BasePass, 29);

  // Scenario 3: Intensive 72-hour museum pass (transit user vs walker)
  const intensive72TransitIndiv = fares.colosseum24h + fares.borgheseWithFee + fares.castelSantAngelo + fares.capitolineBase + fares.atac72h;
  const intensive72WalkerIndiv = fares.colosseum24h + fares.borgheseWithFee + fares.castelSantAngelo + fares.capitolineBase + 4 * fares.bit;
  const intensive72PassBase = fares.romaPass72h + fares.colosseumRomaPassBookingFee + fares.borgheseBookingFee;
  assert.equal(intensive72TransitIndiv, 91);
  assert.equal(intensive72WalkerIndiv, 75);
  assert.equal(Number(intensive72PassBase.toFixed(2)), 66.9);
  assert.equal(Number((intensive72TransitIndiv - intensive72PassBase).toFixed(2)), 24.1);
  assert.equal(Number((intensive72WalkerIndiv - intensive72PassBase).toFixed(2)), 8.1);
});

test("voice audit flags unverified savings and categorical overstatements as advisory warnings", () => {
  const savings = auditCopy("This pass is guaranteed to save money on every trip.", "test");
  assert.ok(savings.some((f) => f.severity === "warning" && f.rule === "unverified-savings"));

  const absolute = auditCopy("Underground slots disappear within minutes and guarantee no lines.", "test");
  assert.ok(absolute.some((f) => f.severity === "warning" && f.rule === "categorical-overstatement"));

  const nuanced = auditCopy("Timed entry reserves your admission window, though security screening still applies.", "test");
  assert.equal(nuanced.length, 0);
});
