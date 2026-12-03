import { formatDate, toOpportunity, withReply, type IntakeAnswers } from "../requests.ts";
import { toOpportunities, type IdeaRow } from "../bulk-ideas.ts";
import type { Assessment, Benefit, Data, Decision, Opportunity, Outcome, Role, Stage } from "./types.js";

export class RuleError extends Error {}

export function today(now: Date): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Europe/London" });
}

function clone(data: Data): Data {
  return JSON.parse(JSON.stringify(data)) as Data;
}

function find(data: Data, ref: string): Opportunity {
  const o = data.opportunities.find((x) => x.ref === ref);
  if (!o) throw new RuleError(`There is no request ${ref}.`);
  return o;
}

export function nextRef(data: Data): string {
  const max = Math.max(0, ...data.opportunities.map((o) => Number(o.ref.replace(/\D/g, "")) || 0));
  return `AIF-${String(max + 1).padStart(3, "0")}`;
}

function moveTo(o: Opportunity, stage: Stage, now: Date) {
  if (stage === "Live" && !(o.business_owner_id && o.business_owner_tested))
    throw new RuleError("It can't go Live until a named business owner has tested it.");
  if (o.stage !== stage) o.status_since = today(now);
  o.stage = stage;
}

export function submitIdea(data: Data, personId: string, answers: IntakeAnswers, now: Date) {
  const d = clone(data);
  const ref = nextRef(d);
  d.opportunities.push({
    ref,
    ...toOpportunity(answers),
    source: "Form",
    source_note: null,
    requester_id: personId,
    stage: "Review",
    status_detail: "New - received",
    status_since: today(now),
    submitted_on: today(now),
    is_restricted: false,
    assessor_id: null,
    engineer_id: null,
    business_owner_tested: false,
    duplicate_of: null,
    jira_key: null,
  } as Opportunity);
  return { data: d, ref };
}

export function replyToQuestion(data: Data, personId: string, ref: string, reply: string, now: Date) {
  const d = clone(data);
  const o = find(d, ref);
  if (o.requester_id !== personId) throw new RuleError("You can only reply to your own requests.");
  if (o.stage !== "Paused") throw new RuleError("This request is not waiting for an answer.");
  if (!reply.trim()) throw new RuleError("Type your answer before sending it.");
  o.description = withReply(o.description, reply, now);
  moveTo(o, "Review", now);
  o.status_detail = "Requester replied - back in review";
  return { data: d };
}

export function ownerTestResult(data: Data, personId: string, ref: string, passed: boolean, note: string, now: Date) {
  const d = clone(data);
  const o = find(d, ref);
  if (o.business_owner_id !== personId) throw new RuleError("Only the business owner can record this test.");
  if (o.stage !== "In progress") throw new RuleError("Only work that is being built can be tested.");
  if (!passed && !note.trim()) throw new RuleError("Say what's wrong, so the engineer can fix it.");
  o.business_owner_tested = passed;
  o.status_detail = passed
    ? `Owner testing passed on ${formatDate(now.toISOString())} - ready for the go-live check`
    : `Owner testing failed: ${note.trim()} - back to the engineer`;
  return { data: d };
}

export function saveAssessment(data: Data, personId: string, a: Omit<Assessment, "assessed_by" | "assessed_at" | "sent_to_panel" | "escalated">, now: Date) {
  const d = clone(data);
  const o = find(d, a.ref);
  const old = d.assessments.find((x) => x.ref === a.ref);
  const next: Assessment = {
    ...a,
    assessed_by: personId,
    assessed_at: now.toISOString(),
    sent_to_panel: old?.sent_to_panel ?? false,
    escalated: old?.escalated ?? false,
  };
  d.assessments = [...d.assessments.filter((x) => x.ref !== a.ref), next];
  o.assessor_id = o.assessor_id ?? personId;
  return { data: d };
}

export function updateDataChecks(
  data: Data,
  ref: string,
  checks: Pick<Opportunity, "personal_data" | "financial_data" | "dpia_status" | "is_restricted">,
) {
  const d = clone(data);
  const o = find(d, ref);
  // Personal data needs a data protection impact assessment
  const dpia = checks.personal_data === true && checks.dpia_status === "Not needed" ? "Required" : checks.dpia_status;
  Object.assign(o, checks, { dpia_status: dpia });
  return { data: d };
}

export function sendToPanel(data: Data, ref: string) {
  const d = clone(data);
  const o = find(d, ref);
  const a = d.assessments.find((x) => x.ref === ref);
  if (!a || Object.values(a.scores).some((v) => v === null))
    throw new RuleError("Score all five criteria before sending it to the triage panel.");
  a.sent_to_panel = true;
  o.status_detail = "On the triage panel's agenda";
  return { data: d };
}

export function escalate(data: Data, ref: string, note: string) {
  const d = clone(data);
  const o = find(d, ref);
  const a = d.assessments.find((x) => x.ref === ref);
  if (a) a.escalated = true;
  o.status_detail = `Escalated to the Director${note.trim() ? `: ${note.trim()}` : ""}`;
  return { data: d };
}

export const STAGE_FOR: Record<Outcome, Stage> = {
  accepted: "In progress",
  needs_information: "Paused",
  deferred: "Deferred",
  declined: "Closed",
  duplicate: "Closed",
  redirected: "Closed",
  no_build_required: "Closed",
};

export type DecisionInput = {
  ref: string;
  outcome: Outcome;
  reason_code: string;
  reason_text: string;
  revisit_on?: string | null;
  engineer_id?: string | null;
  business_owner_id?: string | null;
  duplicate_of?: string | null;
  panel?: string[];
};

export function recordDecision(data: Data, personId: string, input: DecisionInput, now: Date) {
  const d = clone(data);
  const o = find(d, input.ref);
  if (!["Review", "Paused"].includes(o.stage) && input.outcome !== "needs_information")
    throw new RuleError(`${o.ref} has already been decided (it is ${o.stage}).`);
  if (!d.reasonCodes.some((r) => r.code === input.reason_code && r.outcome === input.outcome))
    throw new RuleError("Choose a reason that matches the decision.");
  if (!input.reason_text.trim()) throw new RuleError("Write the reason in plain words: the requester will see it.");
  if (input.outcome === "deferred" && !input.revisit_on) throw new RuleError("A deferral needs a date to look at it again.");
  if (input.outcome === "duplicate" && !input.duplicate_of) throw new RuleError("Say which request it duplicates.");

  const decision: Decision = {
    id: Math.max(0, ...d.decisions.map((x) => x.id)) + 1,
    ref: o.ref,
    outcome: input.outcome,
    reason_code: input.reason_code,
    reason_text: input.reason_text.trim(),
    revisit_on: input.outcome === "deferred" ? input.revisit_on ?? null : null,
    decided_by: personId,
    decided_at: now.toISOString(),
    ...(input.panel?.length ? { panel: input.panel } : {}),
  };
  d.decisions.push(decision);

  moveTo(o, STAGE_FOR[input.outcome], now);
  o.assessor_id = o.assessor_id ?? personId;
  if (input.engineer_id !== undefined) o.engineer_id = input.engineer_id;
  if (input.business_owner_id) o.business_owner_id = input.business_owner_id;
  if (input.outcome === "duplicate") o.duplicate_of = input.duplicate_of ?? null;
  o.status_detail = {
    accepted: "Approved - waiting to start",
    needs_information: "Waiting on the requester",
    deferred: `Deferred - look again by ${formatDate(input.revisit_on ?? null)}`,
    declined: "Closed - declined",
    duplicate: `Closed - duplicate of ${input.duplicate_of}`,
    redirected: "Closed - redirected to another team",
    no_build_required: "Closed - solved without building",
  }[input.outcome];

  const a = d.assessments.find((x) => x.ref === o.ref);
  if (a) {
    a.sent_to_panel = false;
    a.escalated = false;
  }
  return { data: d, decision };
}

export function updateDelivery(
  data: Data,
  ref: string,
  patch: Partial<Pick<Opportunity, "business_owner_id" | "engineer_id" | "status_detail" | "jira_key" | "business_owner_tested" | "dpia_status">>,
) {
  const d = clone(data);
  const o = find(d, ref);
  if (patch.business_owner_id !== undefined && patch.business_owner_id !== o.business_owner_id) o.business_owner_tested = false;
  Object.assign(o, patch);
  return { data: d };
}

export function markLive(data: Data, ref: string, now: Date) {
  const d = clone(data);
  const o = find(d, ref);
  if (o.stage !== "In progress") throw new RuleError("Only work in progress can go Live.");
  if (!(o.dpia_status === "Not needed" || o.dpia_status === "Done"))
    throw new RuleError("The data protection impact assessment must be done first.");
  moveTo(o, "Live", now);
  o.status_detail = "Live - business owner tested and signed off";
  return { data: d };
}

export function saveBenefitReview(
  data: Data,
  ref: string,
  changes: { id: number; actual_hours_per_year?: number | null; actual_gbp_per_year?: number | null; note?: string }[],
  outcome: string,
  notes: string,
  now: Date,
) {
  const d = clone(data);
  const o = find(d, ref);
  for (const c of changes) {
    const b = d.benefits.find((x) => x.id === c.id && x.ref === ref) as Benefit | undefined;
    if (!b) continue;
    if (c.actual_hours_per_year !== undefined) b.actual_hours_per_year = c.actual_hours_per_year;
    if (c.actual_gbp_per_year !== undefined) b.actual_gbp_per_year = c.actual_gbp_per_year;
    if (c.note) b.method = `${b.method}\nActual (${today(now)}): ${c.note}`;
    b.actual_checked_on = today(now);
  }
  o.status_detail = `Benefits review ${formatDate(now.toISOString())}: ${outcome}${notes.trim() ? ` - ${notes.trim()}` : ""}`;
  return { data: d };
}

export function addEstimatedBenefit(
  data: Data,
  ref: string,
  b: Pick<Benefit, "category" | "description" | "method" | "est_hours_per_year" | "est_gbp_per_year" | "rating">,
) {
  const d = clone(data);
  find(d, ref);
  if (d.benefits.some((x) => x.ref === ref && x.category === b.category))
    throw new RuleError(`There is already a ${b.category} benefit for ${ref}: each benefit is counted once.`);
  d.benefits.push({ id: Math.max(0, ...d.benefits.map((x) => x.id)) + 1, ref, ...b, actual_hours_per_year: null, actual_gbp_per_year: null, actual_checked_on: null });
  return { data: d };
}

export function addSeveralIdeas(data: Data, rows: IdeaRow[], event: string, date: string, now: Date) {
  let d = clone(data);
  const refs: string[] = [];
  for (const row of toOpportunities(rows, event, date)) {
    const ref = nextRef(d);
    refs.push(ref);
    d.opportunities.push({
      ref,
      ...row,
      source: "Hackathon",
      stage: "Review",
      status_since: today(now),
      submitted_on: today(now),
      personal_data: null,
      financial_data: null,
      dpia_status: "Not needed",
      is_restricted: false,
      assessor_id: null,
      engineer_id: null,
      business_owner_id: null,
      business_owner_tested: false,
      duplicate_of: null,
      jira_key: null,
    } as Opportunity);
    d = clone(d);
  }
  return { data: d, refs };
}


export function engineerUpdate(data: Data, personId: string, ref: string, note: string, jiraKey: string) {
  const d = clone(data);
  const o = find(d, ref);
  if (o.engineer_id !== personId) throw new RuleError("You can only update requests assigned to you.");
  o.status_detail = note.trim() || o.status_detail;
  o.jira_key = jiraKey.trim().toUpperCase() || null;
  return { data: d };
}


export function addReasonCode(data: Data, code: string, outcome: Outcome) {
  const d = clone(data);
  if (!code) throw new RuleError("Type the reason people will see.");
  if (d.reasonCodes.some((r) => r.code === code)) throw new RuleError("That reason already exists.");
  d.reasonCodes.push({ code, outcome });
  return { data: d };
}

export function setRemindDays(data: Data, days: number) {
  if (!Number.isInteger(days) || days < 1 || days > 90) throw new RuleError("Choose a whole number of days from 1 to 90.");
  const d = clone(data);
  d.settings.remindDays = days;
  return { data: d };
}

export function setRole(data: Data, personId: string, role: Role) {
  const d = clone(data);
  d.roles[personId] = role;
  return { data: d };
}
