// Automated tests for the requester journey's rules (lib/requests.ts).
// Run with:  node --test "test/*.test.mjs"

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EMPTY_ANSWERS,
  checkAnswers,
  latestDecision,
  openQuestion,
  statusWords,
  stepsFor,
  titleFrom,
  toOpportunity,
  withReply,
} from "../lib/requests.ts";

const complete = {
  ...EMPTY_ANSWERS,
  problem: "Line managers type the same details into several leaver forms. We chase the missing ones by email.",
  department: "HR",
  howOften: "Every month",
  peopleInvolved: "3 to 10",
  timeEachTime: "2 hours",
  tools: "Excel, email",
  data: "Yes",
};

test("an empty form lists all seven required answers", () => {
  assert.deepEqual(Object.keys(checkAnswers(EMPTY_ANSWERS)).sort(),
    ["data", "department", "howOften", "peopleInvolved", "problem", "timeEachTime", "tools"]);
});

test("'Not sure' counts as an answer (TC-01, TC-02)", () => {
  assert.deepEqual(checkAnswers(complete), {});
  assert.deepEqual(checkAnswers({ ...complete, timeEachTime: "", timeNotSure: true, data: "Not sure" }), {});
});

test("the title is the first sentence of the problem, kept short", () => {
  assert.equal(titleFrom(complete.problem), "Line managers type the same details into several leaver forms");
  assert.ok(titleFrom("word ".repeat(40)).length <= 81);
});

test("personal data 'Yes' asks for a DPIA; 'Not sure' leaves it for the team to check", () => {
  const yes = toOpportunity(complete);
  assert.equal(yes.personal_data, true);
  assert.equal(yes.dpia_status, "Required");
  const notSure = toOpportunity({ ...complete, data: "Not sure" });
  assert.equal(notSure.personal_data, null);
  assert.equal(notSure.dpia_status, "Not needed");
  assert.equal(toOpportunity({ ...complete, timeNotSure: true }).time_each_time, "Not sure");
});

test("every stage has a plain-language status and next step (TC-28)", () => {
  for (const stage of ["Review", "In progress", "Live", "Paused", "Deferred", "Closed"]) {
    const words = statusWords(stage);
    assert.ok(words.now.length > 0 && words.next.startsWith("Next:"), stage);
  }
  assert.equal(statusWords("Closed", { reason: "Duplicate" }).now, "Not going ahead. Reason: Duplicate.");
});

test("the current step is marked in the progress row", () => {
  assert.deepEqual(stepsFor("Paused").find((s) => s.state === "now")?.label, "Paused");
  assert.deepEqual(stepsFor("Live").filter((s) => s.state === "done").length, 4);
});

test("the open question and the latest decision are picked from the history (TC-13, TC-29)", () => {
  const decisions = [
    { outcome: "needs_information", reason_text: "Which forms?", revisit_on: null, decided_at: "2026-12-01T10:00:00Z" },
    { outcome: "accepted", reason_text: "Saves 200 hours a year", revisit_on: null, decided_at: "2026-12-05T10:00:00Z" },
  ];
  assert.equal(openQuestion(decisions)?.reason_text, "Which forms?");
  assert.equal(latestDecision(decisions)?.outcome, "accepted");
});

test("a reply is added to the description, not written over it", () => {
  const text = withReply("Original problem.", "The three leaver forms.", new Date("2026-12-13T12:00:00Z"));
  assert.match(text, /^Original problem\.\n\nReply from the requester \(13 Dec 2026\): The three leaver forms\.$/);
});
