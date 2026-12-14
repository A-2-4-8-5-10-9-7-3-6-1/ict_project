// Automated tests for the Settings page rules (lib/settings.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { codeFor, labelFor } from "../lib/settings.ts";

test("codes and labels convert both ways", () => {
  assert.equal(labelFor("DUPLICATE_SUBMISSION"), "Duplicate submission");
  assert.equal(codeFor(" Not a priority right now! "), "NOT_A_PRIORITY_RIGHT_NOW");
  assert.equal(labelFor(codeFor("Benefit too small")), "Benefit too small");
});
