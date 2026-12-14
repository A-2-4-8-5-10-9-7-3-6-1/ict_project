// Automated tests for the pipeline board's rules (lib/pipeline.ts) - LAF-39, TC-44.
// Run with:  node --test "test/*.test.mjs"
// Uses Node's built-in test runner, so no extra packages are needed. Node 22
// strips the TypeScript types itself, so the .ts file is imported directly.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  REMIND_DAYS,
  NO_FILTERS,
  cardLabel,
  daysSince,
  flagsFor,
  isOverdue,
  matchesFilters,
  needsDataCheck,
  optionsFor,
} from "../lib/pipeline.ts";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse("2026-12-13T12:00:00Z");
const daysAgo = (n) => new Date(NOW - n * DAY).toISOString().slice(0, 10);

// A request in Review for 3 days with nothing special about it
function request(changes = {}) {
  return {
    ref: "AIF-001",
    title: "Staff leaver forms",
    department: "HR",
    owner: "Khadar Elmi",
    stage: "Review",
    status_since: daysAgo(3),
    status_detail: null,
    personal_data: false,
    financial_data: false,
    dpia_status: "Not needed",
    is_restricted: false,
    duplicate_of: null,
    jira_key: null,
    close_reason: null,
    ...changes,
  };
}

const labels = (r) => flagsFor(r, NOW).map((f) => f.label);

test("days in stage are counted in whole days", () => {
  assert.equal(daysSince(daysAgo(0), NOW), 0);
  assert.equal(daysSince(daysAgo(15), NOW), 15);
});

test("14-day rule: flagged only after MORE than 14 days, like the database's stuck rule", () => {
  assert.equal(REMIND_DAYS, 14);
  assert.equal(isOverdue(request({ status_since: daysAgo(14) }), NOW), false);
  assert.equal(isOverdue(request({ status_since: daysAgo(15) }), NOW), true);
  assert.equal(isOverdue(request({ stage: "Paused", status_since: daysAgo(20) }), NOW), true);
});

test("14-day rule does not apply to Live, Closed or Deferred requests", () => {
  for (const stage of ["Live", "Closed", "Deferred"]) {
    assert.equal(isOverdue(request({ stage, status_since: daysAgo(30) }), NOW), false, stage);
  }
});

test("personal or financial data, or 'Not sure', needs the extra checks", () => {
  assert.equal(needsDataCheck(request()), false);
  assert.equal(needsDataCheck(request({ personal_data: true })), true);
  assert.equal(needsDataCheck(request({ financial_data: true })), true);
  assert.equal(needsDataCheck(request({ personal_data: null })), true);
  assert.deepEqual(labels(request({ personal_data: null })), ["Data not sure"]);
});

test("flags are written in words, not shown by colour alone", () => {
  const r = request({ status_since: daysAgo(16), personal_data: true, dpia_status: "Required", is_restricted: true });
  assert.deepEqual(labels(r), ["Over 14 days in stage", "Personal data", "DPIA required", "Restricted"]);
});

test("a possible duplicate is flagged until it is closed, then the close reason is shown", () => {
  assert.deepEqual(labels(request({ duplicate_of: "AIF-002" })), ["Possible duplicate of AIF-002"]);
  assert.deepEqual(labels(request({ stage: "Closed", duplicate_of: "AIF-002", close_reason: "Duplicate" })), ["Duplicate"]);
});

test("filters: search, business area, owner and flags (TC-16, TC-17)", () => {
  const hr = request();
  const estates = request({ ref: "AIF-002", title: "Room booking confirmations", department: "Estates", owner: null, status_since: daysAgo(20) });
  const all = [hr, estates];
  const shown = (f) => all.filter((r) => matchesFilters(r, { ...NO_FILTERS, ...f }, NOW)).map((r) => r.ref);

  assert.deepEqual(shown({}), ["AIF-001", "AIF-002"]);
  assert.deepEqual(shown({ query: "room" }), ["AIF-002"]);
  assert.deepEqual(shown({ query: "aif-001" }), ["AIF-001"]);
  assert.deepEqual(shown({ department: "HR" }), ["AIF-001"]);
  assert.deepEqual(shown({ owner: "none" }), ["AIF-002"]);
  assert.deepEqual(shown({ owner: "Khadar Elmi" }), ["AIF-001"]);
  assert.deepEqual(shown({ flag: "overdue" }), ["AIF-002"]);
  assert.deepEqual(shown({ department: "HR", flag: "overdue" }), []);
});

test("filter options are sorted and listed once each", () => {
  const rows = [request({ department: "IT" }), request({ department: "Estates" }), request({ department: "IT" })];
  assert.deepEqual(optionsFor(rows, (r) => r.department), ["Estates", "IT"]);
});

test("card's screen-reader name includes owner, Jira key and every flag (TC-38)", () => {
  const label = cardLabel(request({ jira_key: "LAF-101", personal_data: true, duplicate_of: "AIF-009" }), NOW);
  assert.match(label, /AIF-001: Staff leaver forms/);
  assert.match(label, /owner Khadar Elmi/);
  assert.match(label, /3 days in Review/);
  assert.match(label, /Jira LAF-101/);
  assert.match(label, /flags: Personal data, Possible duplicate of AIF-009/);
  assert.match(cardLabel(request({ owner: null }), NOW), /owner not assigned yet/);
});
