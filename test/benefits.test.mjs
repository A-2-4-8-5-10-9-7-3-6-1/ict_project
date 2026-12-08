// Automated tests for the benefits review rules (lib/benefits.ts).
// Run with:  node --test "test/*.test.mjs"

import { test } from "node:test";
import assert from "node:assert/strict";
import { estimateText, inTab, needsCheck, parseActual, reviewNote, unitOf } from "../lib/benefits.ts";

const line = (changes) => ({
  id: 1, category: "Efficiency", description: "Report no longer built by hand", method: "estimate",
  est_hours_per_year: 96, actual_hours_per_year: null, est_gbp_per_year: null, actual_gbp_per_year: null,
  rating: null, actual_checked_on: null, ...changes,
});

test("hours only under Efficiency, pounds only under Financial, words for the rest", () => {
  assert.equal(unitOf("Efficiency"), "hours");
  assert.equal(unitOf("Financial"), "pounds");
  assert.equal(unitOf("Risk reduction"), "words");
});

test("empty means 'not known yet', not zero", () => {
  assert.deepEqual(parseActual(""), { value: null, error: null });
  assert.deepEqual(parseActual("0"), { value: 0, error: null });
  assert.deepEqual(parseActual("£1,500"), { value: 1500, error: null });
  assert.deepEqual(parseActual("78 hours"), { value: 78, error: null });
  assert.ok(parseActual("about 70").error);
  assert.ok(parseActual("-5").error);
});

test("a solution is due a check until every benefit has its actual", () => {
  const due = { benefits: [line(), line({ id: 2, category: "Service", actual_checked_on: "2026-12-01" })] };
  const done = { benefits: [line({ actual_hours_per_year: 78, actual_checked_on: "2026-12-01" })] };
  assert.equal(needsCheck(line()), true);
  assert.equal(inTab(due, "due"), true);
  assert.equal(inTab(done, "due"), false);
  assert.equal(inTab(done, "reviewed"), true);
  assert.equal(inTab(due, "all"), true);
});

test("estimates read in plain words", () => {
  assert.equal(estimateText(line()), "96 staff hours a year");
  assert.equal(estimateText(line({ category: "Financial", est_hours_per_year: null, est_gbp_per_year: 4500 })), "£4,500 a year");
  assert.equal(estimateText(line({ category: "Service", rating: "High" })), "Report no longer built by hand (High)");
  assert.equal(reviewNote("Met", " Saves a day a month ", "2026-12-13"), "Benefits review 2026-12-13: Met - Saves a day a month");
});
