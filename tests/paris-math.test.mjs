import assert from "node:assert/strict";
import test from "node:test";

test("Eiffel Tower official 2026 and Jan 11 2027 tariffs match published deltas", () => {
  const stairs2nd2026 = 14.8;
  const stairs2nd2027 = 15.2;
  const lift2nd2026 = 23.5;
  const lift2nd2027 = 24.1;
  const stairsSummit2026 = 28.0;
  const stairsSummit2027 = 28.8;
  const liftSummit2026 = 36.7;
  const liftSummit2027 = 37.7;

  // Summit lift premium over 2nd floor lift
  assert.equal(Number((liftSummit2026 - lift2nd2026).toFixed(2)), 13.2);
  assert.equal(Number((liftSummit2027 - lift2nd2027).toFixed(2)), 13.6);

  // Stairs savings to 2nd floor vs lift
  assert.equal(Number((lift2nd2026 - stairs2nd2026).toFixed(2)), 8.7);
  assert.equal(Number((lift2nd2027 - stairs2nd2027).toFixed(2)), 8.9);

  // Stairs + Summit lift savings vs Lift all the way
  assert.equal(Number((liftSummit2026 - stairsSummit2026).toFixed(2)), 8.7);
  assert.equal(Number((liftSummit2027 - stairsSummit2027).toFixed(2)), 8.9);
});

test("Musée d'Orsay and Musée de l'Orangerie official totals are reproducible", () => {
  const orsayOnline = 16.0;
  const orangerieOnline = 12.5;
  const orsayOnsite = 14.0;
  const orangerieOnsite = 11.0;

  assert.equal(Number((orsayOnline + orangerieOnline).toFixed(2)), 28.5);
  assert.equal(Number((orsayOnsite + orangerieOnsite).toFixed(2)), 25.0);
});

test("Disneyland Paris RER A and 1-park vs 2-park budget examples are reproducible", () => {
  const rerAdultOneWay = 2.55;
  const rerAdultReturn = Number((rerAdultOneWay * 2).toFixed(2));
  const rerChildOneWay = 1.3;
  const rerChildReturn = Number((rerChildOneWay * 2).toFixed(2));
  assert.equal(rerAdultReturn, 5.1);
  assert.equal(rerChildReturn, 2.6);

  // Family of 4 (2 adults + 2 children 4-9) RER A return
  const familyRerReturn = Number((2 * rerAdultReturn + 2 * rerChildReturn).toFixed(2));
  assert.equal(familyRerReturn, 15.4);

  // Off-peak example comparison (1-day 1-park €62 vs 1-day 2-park €97; delta €35/person)
  const oneParkOffPeak = 62;
  const twoParkOffPeak = 97;
  assert.equal(twoParkOffPeak - oneParkOffPeak, 35);
  assert.equal(2 * (twoParkOffPeak - oneParkOffPeak), 70);
  assert.equal(4 * (twoParkOffPeak - oneParkOffPeak), 140);
});
