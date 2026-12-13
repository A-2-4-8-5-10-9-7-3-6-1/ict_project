// Shared pipeline definitions for the board (app/pipeline/page.tsx).
// Plain data and plain functions only: no Supabase and no Tailwind classes,
// so it is easy to read and test.

// The six agreed stage names, exactly as in the database's stages table.
// The same list as lib/stages.ts on the governance branch (laf-38).
export const STAGES = [
  "Review",
  "In progress",
  "Live",
  "Paused",
  "Deferred",
  "Closed",
] as const;

export type Stage = (typeof STAGES)[number];

/**
 * The reminder rule: a request gets the "waiting" flag when it has been in the
 * same stage for MORE than this many days. The database uses the same rule
 * for "stuck" requests (supabase/08_dashboard.sql: current_date - status_since > 14).
 */
export const REMIND_DAYS = 14;

/** Stages where the reminder does not apply: finished, or parked on purpose with a revisit date. */
const NO_REMINDER: Stage[] = ["Live", "Closed", "Deferred"];

/** One card on the board, built from a row of the opportunities table. */
export type PipelineRequest = {
  ref: string; // e.g. AIF-014
  title: string;
  department: string;
  owner: string | null; // the person who has the next step
  stage: Stage;
  status_since: string; // date the request entered its current stage
  status_detail: string | null;
  personal_data: boolean | null; // null = "Not sure"
  financial_data: boolean | null;
  dpia_status: string;
  is_restricted: boolean;
  duplicate_of: string | null;
  jira_key: string | null;
  close_reason: string | null; // from the latest decision, for Closed requests
};

export type FlagKind = "alert" | "data" | "duplicate" | "restricted" | "info";
export type Flag = { label: string; kind: FlagKind };

const DAY = 24 * 60 * 60 * 1000;

/** Whole days between a date and now (never negative). */
export function daysSince(isoDate: string, now: number): number {
  return Math.max(0, Math.floor((now - new Date(isoDate).getTime()) / DAY));
}

export function isOverdue(r: PipelineRequest, now: number): boolean {
  return !NO_REMINDER.includes(r.stage) && daysSince(r.status_since, now) > REMIND_DAYS;
}

/** Personal or financial data was ticked (or "Not sure"): needs the extra checks. */
export function needsDataCheck(r: PipelineRequest): boolean {
  return r.personal_data !== false || r.financial_data === true;
}

/** Every flag is written in words, so nothing relies on colour alone (WCAG 1.4.1). */
export function flagsFor(r: PipelineRequest, now: number): Flag[] {
  const flags: Flag[] = [];
  if (isOverdue(r, now)) flags.push({ label: `Over ${REMIND_DAYS} days in stage`, kind: "alert" });
  if (r.personal_data === true) flags.push({ label: "Personal data", kind: "data" });
  if (r.financial_data === true) flags.push({ label: "Financial data", kind: "data" });
  if (r.personal_data === null) flags.push({ label: "Data not sure", kind: "data" });
  if (r.dpia_status === "Required" || r.dpia_status === "In progress")
    flags.push({ label: `DPIA ${r.dpia_status.toLowerCase()}`, kind: "data" });
  if (r.is_restricted) flags.push({ label: "Restricted", kind: "restricted" });
  if (r.duplicate_of && r.stage !== "Closed")
    flags.push({ label: `Possible duplicate of ${r.duplicate_of}`, kind: "duplicate" });
  if (r.stage === "Closed" && r.close_reason) flags.push({ label: r.close_reason, kind: "info" });
  return flags;
}

// ---------- Filters (wireframe 03: business area, owner, flags) ----------

export const FLAG_FILTERS = {
  all: "All requests",
  overdue: `Over ${REMIND_DAYS} days in stage`,
  data: "Personal or financial data",
  duplicate: "Possible duplicates",
  restricted: "Restricted",
} as const;

export type FlagFilter = keyof typeof FLAG_FILTERS;

export type Filters = {
  query: string;
  department: string; // "" = all
  owner: string; // "" = all, "none" = no owner yet
  flag: FlagFilter;
};

export const NO_FILTERS: Filters = { query: "", department: "", owner: "", flag: "all" };

export function matchesFilters(r: PipelineRequest, f: Filters, now: number): boolean {
  const q = f.query.trim().toLowerCase();
  if (q && ![r.title, r.department, r.owner ?? "", r.ref, r.jira_key ?? ""].some((v) => v.toLowerCase().includes(q)))
    return false;
  if (f.department && r.department !== f.department) return false;
  if (f.owner === "none" && r.owner !== null) return false;
  if (f.owner && f.owner !== "none" && r.owner !== f.owner) return false;
  if (f.flag === "overdue" && !isOverdue(r, now)) return false;
  if (f.flag === "data" && !needsDataCheck(r)) return false;
  if (f.flag === "duplicate" && !(r.duplicate_of && r.stage !== "Closed")) return false;
  if (f.flag === "restricted" && !r.is_restricted) return false;
  return true;
}

/** Sorted, de-duplicated values for a filter dropdown. */
export function optionsFor(requests: PipelineRequest[], pick: (r: PipelineRequest) => string | null): string[] {
  return [...new Set(requests.map(pick).filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b));
}

// ---------- Words for screen readers ----------

/** The card's accessible name: everything a sighted user can read on the card (TC-38). */
export function cardLabel(r: PipelineRequest, now: number): string {
  const days = daysSince(r.status_since, now);
  const parts = [
    `${r.ref}: ${r.title}`,
    r.department,
    `owner ${r.owner ?? "not assigned yet"}`,
    `${days} ${days === 1 ? "day" : "days"} in ${r.stage}`,
  ];
  if (r.jira_key) parts.push(`Jira ${r.jira_key}`);
  const flags = flagsFor(r, now).map((f) => f.label);
  if (flags.length) parts.push(`flags: ${flags.join(", ")}`);
  return parts.join(", ");
}

/** Plain-language names for the decision outcomes that close a request. */
export const CLOSE_REASONS: Record<string, string> = {
  declined: "Declined",
  duplicate: "Duplicate",
  redirected: "Redirected",
  no_build_required: "No build required",
};
