import { test } from "node:test";
import assert from "node:assert/strict";
import { similarRequests } from "../lib/similar.ts";

test("finds the Clearing call-back requests as possible duplicates (wireframe 06)", () => {
  const all = [
    { ref: "AIF-011", title: "Clearing call-backs spread across spreadsheets", description: "Call-back requests during Clearing are logged in several spreadsheets." },
    { ref: "AIF-013", title: "Shared tracker for Clearing call-backs", description: "One tracker for Clearing call-backs." },
    { ref: "AIF-001", title: "Monthly budget report built by hand", description: "Two staff copy figures from finance exports." },
  ];
  assert.deepEqual(similarRequests(all[1], all).map((o) => o.ref), ["AIF-011"]);
  assert.deepEqual(similarRequests(all[2], all), []);
});

test("closed requests and linked duplicates are not suggested again", () => {
  const a = { ref: "AIF-011", title: "Clearing call-backs spread across spreadsheets", description: "", stage: "Review", duplicate_of: null };
  const b = { ref: "AIF-013", title: "Shared tracker for Clearing call-backs", description: "", stage: "Closed", duplicate_of: "AIF-011" };
  assert.deepEqual(similarRequests(a, [a, b]), []);
});
