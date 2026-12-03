export const HOW_OFTEN = ["Every day", "Every week", "Every month", "Less often", "Not sure"] as const;
export const PEOPLE_INVOLVED = ["1 to 2", "3 to 10", "More than 10", "Not sure"] as const;
export const DATA_ANSWERS = ["Yes", "No", "Not sure"] as const;
export type DataAnswer = (typeof DATA_ANSWERS)[number];

export type IntakeAnswers = {
  problem: string;
  department: string;
  howOften: string;
  peopleInvolved: string;
  timeEachTime: string;
  timeNotSure: boolean;
  tools: string;
  data: DataAnswer | "";
  businessOwnerId: string; // "" = not given
  deadline: string;
};

export const EMPTY_ANSWERS: IntakeAnswers = {
  problem: "",
  department: "",
  howOften: "",
  peopleInvolved: "",
  timeEachTime: "",
  timeNotSure: false,
  tools: "",
  data: "",
  businessOwnerId: "",
  deadline: "",
};

export type FieldErrors = Partial<Record<keyof IntakeAnswers, string>>;

export function checkAnswers(a: IntakeAnswers): FieldErrors {
  const errors: FieldErrors = {};
  if (a.problem.trim().length < 10) errors.problem = "Describe the problem in a sentence or two.";
  if (!a.department) errors.department = "Choose the team or department it affects.";
  if (!a.howOften) errors.howOften = "Choose how often the task happens, or Not sure.";
  if (!a.peopleInvolved) errors.peopleInvolved = "Choose how many people are involved, or Not sure.";
  if (!a.timeNotSure && !a.timeEachTime.trim())
    errors.timeEachTime = "Say roughly how long it takes each time, or tick Not sure.";
  if (!a.tools.trim()) errors.tools = "Say which tools you use, for example Excel, email or a paper form.";
  if (!a.data) errors.data = "Choose Yes, No or Not sure.";
  return errors;
}

export function titleFrom(problem: string, max = 80): string {
  const text = problem.trim().replace(/\s+/g, " ");
  const firstSentence = text.split(/(?<=[.!?])\s/)[0];
  if (firstSentence.length <= max) return firstSentence.replace(/[.!?]$/, "");
  const cut = firstSentence.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 40 ? cut.lastIndexOf(" ") : max).trim()}…`;
}

export function toOpportunity(a: IntakeAnswers) {
  const personal = a.data === "Yes" ? true : a.data === "No" ? false : null;
  return {
    title: titleFrom(a.problem),
    description: a.problem.trim(),
    department: a.department,
    how_often: a.howOften,
    people_involved: a.peopleInvolved,
    time_each_time: a.timeNotSure ? "Not sure" : a.timeEachTime.trim(),
    tools_used: a.tools.trim(),
    personal_data: personal,
    financial_data: a.data === "No" ? false : null,
    dpia_status: personal === true ? "Required" : "Not needed",
    business_owner_id: a.businessOwnerId || null,
    deadline_note: a.deadline.trim() || null,
  };
}

export type Stage = "Review" | "In progress" | "Live" | "Paused" | "Deferred" | "Closed";

export function statusWords(
  stage: Stage,
  extra: { liveSince?: string; revisitOn?: string | null; reason?: string | null } = {},
): { now: string; next: string } {
  switch (stage) {
    case "Review":
      return { now: "We're looking at your idea.", next: "Next: we'll tell you the decision and why." };
    case "Paused":
      return { now: "We need more information from you.", next: "Next: reply, and we'll carry on with the review." };
    case "In progress":
      return { now: "We're building a solution.", next: "Next: the business owner tests it before it goes live." };
    case "Live":
      return {
        now: `Your solution has been live since ${extra.liveSince ?? "recently"}.`,
        next: "Next: we'll check how much time it saves.",
      };
    case "Deferred":
      return {
        now: "Worth doing, but not yet.",
        next: extra.revisitOn ? `Next: we'll look at it again by ${extra.revisitOn}.` : "Next: we'll look at it again later.",
      };
    case "Closed":
      return {
        now: `Not going ahead.${extra.reason ? ` Reason: ${extra.reason}.` : ""}`,
        next: "Next: nothing more to do. Contact us if you have questions.",
      };
  }
}

export const STAGE_CHIP: Record<Stage, string> = {
  Review: "Review",
  "In progress": "In progress",
  Live: "Live",
  Paused: "Paused",
  Deferred: "Deferred",
  Closed: "Closed",
};

export type Step = { label: string; state: "done" | "now" | "todo" };

export function stepsFor(stage: Stage): Step[] {
  const s = (label: string, state: Step["state"]): Step => ({ label, state });
  switch (stage) {
    case "Review":
      return [s("Received", "done"), s("Review", "now"), s("Decision", "todo"), s("In progress", "todo"), s("Live", "todo")];
    case "Paused":
      return [s("Received", "done"), s("Review", "done"), s("Paused", "now"), s("Decision", "todo"), s("Live", "todo")];
    case "In progress":
      return [s("Received", "done"), s("Review", "done"), s("Approved", "done"), s("In progress", "now"), s("Live", "todo")];
    case "Live":
      return [s("Received", "done"), s("Review", "done"), s("Approved", "done"), s("In progress", "done"), s("Live", "now")];
    case "Deferred":
      return [s("Received", "done"), s("Review", "done"), s("Deferred", "now")];
    case "Closed":
      return [s("Received", "done"), s("Review", "done"), s("Closed", "now")];
  }
}

export const OUTCOME_WORDS: Record<string, string> = {
  accepted: "Approved",
  needs_information: "Paused: the team asked for more information",
  deferred: "Deferred",
  declined: "Declined",
  duplicate: "Duplicate",
  redirected: "Redirected to another team",
  no_build_required: "No build required",
};

export type Decision = {
  outcome: string;
  reason_text: string;
  revisit_on: string | null;
  decided_at: string;
};

export function newestFirst(decisions: Decision[]): Decision[] {
  return [...decisions].sort((a, b) => b.decided_at.localeCompare(a.decided_at));
}

export function openQuestion(decisions: Decision[]): Decision | null {
  return newestFirst(decisions).find((d) => d.outcome === "needs_information") ?? null;
}

export function latestDecision(decisions: Decision[]): Decision | null {
  return newestFirst(decisions).find((d) => d.outcome !== "needs_information") ?? null;
}

export function formatDate(value: string | null): string {
  if (!value) return "–";
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });
}

export function todayIso(now: Date): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Europe/London" });
}

export function withReply(description: string, reply: string, now: Date): string {
  return `${description.trim()}\n\nReply from the requester (${formatDate(now.toISOString())}): ${reply.trim()}`;
}
