// Automated tests for what each role can do (lib/store/actions.ts), on the team's test data.
// Run with:  node --test "test/*.test.mjs"

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fromSeed } from "../lib/store/seed.ts";
import * as A from "../lib/store/actions.ts";
import { EMPTY_ANSWERS } from "../lib/requests.ts";

const data = () => fromSeed(JSON.parse(readFileSync(new URL("../lib/store/seed.json", import.meta.url))));
const NOW = new Date("2026-12-13T12:00:00Z");
const id = (d, name) => d.people.find((p) => p.full_name === name).id;
const opp = (d, ref) => d.opportunities.find((o) => o.ref === ref);

test("the test data loads with roles for every persona", () => {
  const d = data();
  assert.equal(d.opportunities.length, 15);
  assert.equal(d.roles[id(d, "Khadar Elmi")], "dpm");
  assert.equal(d.roles[id(d, "Lucas Valadares")], "triage");
  assert.equal(d.roles[id(d, "Sabrina Talukder")], "requester");
  assert.equal(d.assessments.filter((a) => a.sent_to_panel).length, 2);
});

test("a requester submits an idea and gets the next reference, in Review", () => {
  const d = data();
  const answers = { ...EMPTY_ANSWERS, problem: "Room bookings are confirmed by hand.", department: "Library", howOften: "Every day",
    peopleInvolved: "1 to 2", timeEachTime: "1 hour", tools: "Email", data: "No" };
  const { data: d2, ref } = A.submitIdea(d, id(d, "Sabrina Talukder"), answers, NOW);
  assert.equal(ref, "AIF-016");
  assert.equal(opp(d2, ref).stage, "Review");
  assert.equal(opp(d2, ref).requester_id, id(d, "Sabrina Talukder"));
  assert.equal(d.opportunities.length, 15, "the original data is not changed");
});

test("only the requester can reply, and only while Paused; it goes back to Review", () => {
  const d = data();
  assert.throws(() => A.replyToQuestion(d, id(d, "Sabrina Talukder"), "AIF-012", "Yes", NOW), A.RuleError);
  const { data: d2 } = A.replyToQuestion(d, id(d, "Morag Sinclair"), "AIF-012", "It's the exam board forms.", NOW);
  assert.equal(opp(d2, "AIF-012").stage, "Review");
  assert.match(opp(d2, "AIF-012").description, /Reply from the requester/);
});

test("decisions: reason must match, deferral needs a date, history is added to", () => {
  const d = data();
  const panel = id(d, "Lucas Valadares");
  assert.throws(() => A.recordDecision(d, panel, { ref: "AIF-011", outcome: "accepted", reason_code: "LOW_PRIORITY", reason_text: "x" }, NOW), /matches the decision/);
  assert.throws(() => A.recordDecision(d, panel, { ref: "AIF-011", outcome: "deferred", reason_code: "LOW_PRIORITY", reason_text: "Later" }, NOW), /date/);
  const { data: d2 } = A.recordDecision(d, panel, { ref: "AIF-011", outcome: "accepted", reason_code: "SUFFICIENT_BENEFITS",
    reason_text: "Saves hundreds of hours.", engineer_id: id(d, "Tariq Al-Rashidi"), panel: ["Lucas Valadares"] }, NOW);
  assert.equal(opp(d2, "AIF-011").stage, "In progress");
  assert.equal(opp(d2, "AIF-011").status_since, "2026-12-13");
  assert.equal(d2.decisions.length, d.decisions.length + 1);
  assert.deepEqual(d2.decisions.at(-1).panel, ["Lucas Valadares"]);
  assert.equal(d2.assessments.find((a) => a.ref === "AIF-011").sent_to_panel, false, "leaves the agenda");
  assert.throws(() => A.recordDecision(d2, panel, { ref: "AIF-011", outcome: "declined", reason_code: "UNACCEPTABLE_RISK", reason_text: "x" }, NOW), /already been decided/);
});

test("nothing goes Live without a named business owner who has tested it", () => {
  const d = data();
  assert.throws(() => A.markLive(d, "AIF-003", NOW), /business owner has tested/);
  assert.throws(() => A.ownerTestResult(d, id(d, "Sabrina Talukder"), "AIF-003", true, "", NOW), /business owner/);
  const { data: d2 } = A.ownerTestResult(d, id(d, "Tomasz Zieliński"), "AIF-003", true, "", NOW);
  const { data: d3 } = A.markLive(d2, "AIF-003", NOW);
  assert.equal(opp(d3, "AIF-003").stage, "Live");
});

test("a new business owner has to test it again", () => {
  const d = data();
  const { data: d2 } = A.ownerTestResult(d, id(d, "Tomasz Zieliński"), "AIF-003", true, "", NOW);
  const { data: d3 } = A.updateDelivery(d2, "AIF-003", { business_owner_id: id(d, "Sabrina Talukder") });
  assert.equal(opp(d3, "AIF-003").business_owner_tested, false);
});

test("engineers can only update work assigned to them", () => {
  const d = data();
  assert.throws(() => A.engineerUpdate(d, id(d, "Tariq Al-Rashidi"), "AIF-006", "x", ""), /assigned to you/);
  const { data: d2 } = A.engineerUpdate(d, id(d, "Tariq Al-Rashidi"), "AIF-004", "First version on test data", "laf-101");
  assert.equal(opp(d2, "AIF-004").jira_key, "LAF-101");
});

test("sending to the panel needs all five scores", () => {
  const d = data();
  assert.throws(() => A.sendToPanel(d, "AIF-015"), /Score all five/);
});

import { summarise } from "../lib/store/summary.ts";

test("governance totals match the database's check (940 h estimated, 78 h actual, £15,500 estimated)", () => {
  const s = summarise(data(), NOW.getTime());
  assert.equal(s.hours.estimated, 940);
  assert.equal(s.hours.actual, 78);
  assert.equal(s.pounds.estimated, 15500);
  assert.equal(s.byStage.Closed, 4);
  assert.equal(s.live, 2);
});
