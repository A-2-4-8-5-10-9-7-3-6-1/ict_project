// Shared pipeline definitions: change stage names or the reminder period here only.

export const STAGES = [
  "Review",
  "In progress",
  "Live",
  "Paused",
  "Deferred",
  "Closed",
] as const;

export type Stage = (typeof STAGES)[number];

/** A request gets the "No update" flag after this many days without a change. */
export const REMIND_DAYS = 14;

/** Stages where the "No update" reminder does not apply. */
const FINISHED: Stage[] = ["Live", "Closed"];

export type PipelineRequest = {
  id: string;
  ref: string; // e.g. AIF-0001
  title: string;
  business_area: string;
  owner: string | null;
  stage: Stage;
  stage_changed_at: string; // ISO date
  updated_at: string; // ISO date
  personal_data: boolean;
  possible_duplicate: boolean;
  fast_track: boolean;
  escalated: boolean;
  jira_key: string | null;
  close_reason: string | null;
};

export type FlagKind = "alert" | "data" | "duplicate" | "fast" | "escalated" | "info";
export type Flag = { label: string; kind: FlagKind };

const DAY = 24 * 60 * 60 * 1000;

export function daysSince(iso: string, now: number): number {
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / DAY));
}

export function isOverdue(r: PipelineRequest, now: number): boolean {
  return !FINISHED.includes(r.stage) && daysSince(r.updated_at, now) >= REMIND_DAYS;
}

export function flagsFor(r: PipelineRequest, now: number): Flag[] {
  const flags: Flag[] = [];
  if (isOverdue(r, now)) flags.push({ label: `No update ${REMIND_DAYS}+ days`, kind: "alert" });
  if (r.personal_data) flags.push({ label: "Personal data", kind: "data" });
  if (r.possible_duplicate) flags.push({ label: "Possible duplicate", kind: "duplicate" });
  if (r.fast_track) flags.push({ label: "Fast track", kind: "fast" });
  if (r.escalated) flags.push({ label: "Escalated to Director", kind: "escalated" });
  if (r.stage === "Closed" && r.close_reason) flags.push({ label: r.close_reason, kind: "info" });
  return flags;
}

/** Sample data matching the mid-fi wireframes, used until the Supabase table exists. */
export function sampleRequests(now: number): PipelineRequest[] {
  const ago = (days: number) => new Date(now - days * DAY).toISOString();
  const base = {
    owner: null,
    personal_data: false,
    possible_duplicate: false,
    fast_track: false,
    escalated: false,
    jira_key: null,
    close_reason: null,
  };
  return [
    { ...base, id: "1", ref: "AIF-0001", title: "Staff leaver forms", business_area: "HR", owner: "Digital Project Manager", stage: "Review", stage_changed_at: ago(3), updated_at: ago(1), personal_data: true },
    { ...base, id: "2", ref: "AIF-0002", title: "Contracts tracked in a spreadsheet only one person can see", business_area: "Procurement", stage: "Review", stage_changed_at: ago(2), updated_at: ago(2), possible_duplicate: true },
    { ...base, id: "3", ref: "AIF-0003", title: "Hackathon idea 1 of 6", business_area: "Estates", stage: "Review", stage_changed_at: ago(1), updated_at: ago(1) },
    { ...base, id: "4", ref: "AIF-0004", title: "Room booking confirmations", business_area: "Estates", owner: "Digital Project Manager", stage: "Review", stage_changed_at: ago(5), updated_at: ago(4), fast_track: true },
    { ...base, id: "5", ref: "AIF-0005", title: "Student finance query routing", business_area: "Finance", owner: "Digital Project Manager", stage: "Review", stage_changed_at: ago(6), updated_at: ago(3), escalated: true },
    { ...base, id: "6", ref: "AIF-0006", title: "Supplier invoice matching", business_area: "Finance", owner: "AI Foundry Engineer", stage: "In progress", stage_changed_at: ago(20), updated_at: ago(16), jira_key: "LAF-101" },
    { ...base, id: "7", ref: "AIF-0007", title: "Timetable change notices", business_area: "Registry", owner: "AI Foundry Engineer", stage: "In progress", stage_changed_at: ago(8), updated_at: ago(2), jira_key: "LAF-102" },
    { ...base, id: "8", ref: "AIF-0008", title: "Task cut from about two weeks to about two hours", business_area: "Registry", owner: "Business owner", stage: "Live", stage_changed_at: ago(30), updated_at: ago(30), jira_key: "LAF-090" },
    { ...base, id: "9", ref: "AIF-0009", title: "Monthly report put together by hand from a shared inbox", business_area: "IT/Digital", owner: "Digital Project Manager", stage: "Paused", stage_changed_at: ago(15), updated_at: ago(15) },
    { ...base, id: "10", ref: "AIF-0010", title: "Visitor sign-in log", business_area: "Estates", owner: "Digital Project Manager", stage: "Deferred", stage_changed_at: ago(10), updated_at: ago(10) },
    { ...base, id: "11", ref: "AIF-0011", title: "Second leaver form request", business_area: "HR", owner: "Digital Project Manager", stage: "Closed", stage_changed_at: ago(4), updated_at: ago(4), close_reason: "Duplicate" },
  ];
}
