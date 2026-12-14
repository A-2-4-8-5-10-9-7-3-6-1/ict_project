// Automated tests for "Add several ideas" (lib/bulk-ideas.ts).
// Run with:  node --test "test/*.test.mjs"

import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_ROW, parsePasted, rowErrors, toOpportunities } from "../lib/bulk-ideas.ts";

const teams = ["Estates", "HR"];
const people = [{ id: "p1", full_name: "Elif Aksoy" }, { id: "p2", full_name: "Niamh Devlin" }];

test("blank rows are ignored; part-filled rows say what is missing", () => {
  const rows = [{ ...EMPTY_ROW }, { ...EMPTY_ROW, title: "Room bookings" }];
  assert.deepEqual(rowErrors(rows), { 2: "Idea 2 needs a team and a contact." });
});

test("a table pasted from a spreadsheet fills the rows, matching names", () => {
  const rows = parsePasted("Room bookings\tConfirmations by hand\testates\telif aksoy\n\nVisitor log", teams, people);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { title: "Room bookings", problem: "Confirmations by hand", department: "Estates", contactId: "p1" });
  assert.deepEqual(rows[1], { title: "Visitor log", problem: "", department: "", contactId: "" });
});

test("each idea becomes its own request, tagged with the event", () => {
  const out = toOpportunities(
    [{ title: "Room bookings", problem: "", department: "Estates", contactId: "p1" }, { ...EMPTY_ROW }],
    " Estates hackathon ", "12 Dec 2026",
  );
  assert.equal(out.length, 1);
  assert.equal(out[0].source, "Hackathon");
  assert.equal(out[0].source_note, "Estates hackathon, 12 Dec 2026");
  assert.equal(out[0].description, "Room bookings");
  assert.equal(out[0].requester_id, "p1");
});
