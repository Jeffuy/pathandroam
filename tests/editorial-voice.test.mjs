import assert from "node:assert/strict";
import test from "node:test";
import { auditCopy, auditEditorialVoice, auditRenderedVoice } from "../scripts/editorial-voice-audit.mjs";

test("internal notes and unfinished placeholders block publication", () => {
  for (const copy of ["TODO: verify this source", "[insert the ticket price]", "Note to Codex: rewrite later", "TBD", "As an AI language model, I wrote this."]) {
    assert.ok(auditCopy(copy, "/test").some(finding => finding.severity === "error"), copy);
  }
});

test("workflow leakage and sales language are contextual warnings", () => {
  for (const copy of ["I selected another listing to include.", "The catalogue product comes first.", "Don't miss out on a hidden gem.", "Follow the coast — then turn inland."]) {
    const findings = auditCopy(copy, "/test");
    assert.ok(findings.length && findings.every(finding => finding.severity === "warning"), copy);
  }
});

test("specific conditions, provider attribution and disclosure are legitimate", () => {
  for (const copy of [
    "Lally Tours lists admission as included. Check the last coach if you land after midnight.",
    "Path & Roam may earn a commission through affiliate links, at no extra cost to you.",
    "Book ahead for a timed entry, especially if you need a morning slot.",
    "I took the 343 after a nighttime flight. I paid in cash on that trip.",
    "Follow [the current timetable](https://example.test/todo-check).",
    "The museum catalog describes the painting as an early work.",
  ]) assert.deepEqual(auditCopy(copy, "/test"), [], copy);
});

test("the source audit catches reused openings, paragraphs, and copy in booking details", () => {
  const shared = "Whether you're coming from the airport or travelling across town, leave time to change at the station and find the next platform with all your bags.";
  const prototype = { contentType: "article", countrySlug: "italy", citySlug: "rome", draft: false };
  const diagnostics = auditEditorialVoice([
    { ...prototype, slug: "first", body: shared, bookingOptions: { ticket: { details: "TODO: verify extra fees" } } },
    { ...prototype, slug: "second", body: shared.replace("platform", "service") },
    { ...prototype, slug: "draft", draft: true, body: "TODO: not public yet" },
  ]);
  assert.ok(diagnostics.some(finding => finding.rule === "repeated-opening"));
  assert.ok(diagnostics.some(finding => finding.rule === "similar-paragraph"));
  assert.equal(diagnostics.filter(finding => finding.severity === "error").length, 1);
});

test("rendered audit scans shared and closed copy without reading link targets or scripts", () => {
  const markup = '<header><p>Information</p></header><main><details><summary>See more</summary><p>[insert the collection time]</p></details><a href="https://example.test/TODO">Check dates</a><script>TODO: internal script string</script></main>';
  assert.deepEqual(auditRenderedVoice(markup, "/test").map(result => result.rule), ["placeholder"]);
});
