export const STAGES = [
  "Review",
  "In progress",
  "Live",
  "Paused",
  "Deferred",
  "Closed",
] as const;

export type Stage = (typeof STAGES)[number];

export const REMIND_DAYS = 14;

const NO_REMINDER: Stage[] = ["Live", "Closed", "Deferred"];

export type PipelineRequest = {
  ref: string; 
  title: string;
  department: string;
  owner: string | null; 
  stage: Stage;
  status_since: string; 
  status_detail: string | null;
  personal_data: boolean | null; 
  financial_data: boolean | null;
  dpia_status: string;
  is_restricted: boolean;
  duplicate_of: string | null;
  jira_key: string | null;
  close_reason: string | null; 
  escalated?: boolean; 
  fast_track?: boolean; 
};

export type FlagKind = "alert" | "data" | "duplicate" | "restricted" | "info" | "escalated" | "fast";
export type Flag = { label: string; kind: FlagKind };

const DAY = 24 * 60 * 60 * 1000;

export function daysSince(isoDate: string, now: number): number {
  return Math.max(0, Math.floor((now - new Date(isoDate).getTime()) / DAY));
}

export function isOverdue(r: PipelineRequest, now: number): boolean {
  return !NO_REMINDER.includes(r.stage) && daysSince(r.status_since, now) > REMIND_DAYS;
}

export function needsDataCheck(r: PipelineRequest): boolean {
  return r.personal_data !== false || r.financial_data === true;
}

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
  if (r.fast_track && (r.stage === "Review" || r.stage === "In progress")) flags.push({ label: "Fast track", kind: "fast" });
  if (r.escalated && r.stage === "Review") flags.push({ label: "Escalated to Director", kind: "escalated" });
  if (r.stage === "Closed" && r.close_reason) flags.push({ label: r.close_reason, kind: "info" });
  return flags;
}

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
  department: string; 
  owner: string; 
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

export function optionsFor(requests: PipelineRequest[], pick: (r: PipelineRequest) => string | null): string[] {
  return [...new Set(requests.map(pick).filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b));
}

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

export const CLOSE_REASONS: Record<string, string> = {
  declined: "Declined",
  duplicate: "Duplicate",
  redirected: "Redirected",
  no_build_required: "No build required",
};
