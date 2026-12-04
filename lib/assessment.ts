// Shared values and small helpers for the "Assessment and decision" screen.
// Nothing in here talks to Supabase; it is plain data and plain functions,
// so it is easy to read and test.

// ---------- Scoring ----------

// The five PID criteria. "column" is the column name in the assessments
// table, "noteColumn" is where its optional note is stored.
// For every criterion 5 is good (see the hints).
export const CRITERIA = [
  {
    column: "strategic_alignment",
    noteColumn: "strategic_note",
    label: "Strategic alignment",
    hint: "5 = fits the strategy well",
    weight: 0.2,
  },
  {
    column: "benefit_potential",
    noteColumn: "benefit_note",
    label: "Benefit potential",
    hint: "5 = large benefit",
    weight: 0.3,
  },
  {
    column: "complexity",
    noteColumn: "complexity_note",
    label: "Complexity (including risk)",
    hint: "5 = simple, low risk",
    weight: 0.1,
  },
  {
    column: "resource_requirements",
    noteColumn: "resource_note",
    label: "Resource requirements",
    hint: "5 = needs little time",
    weight: 0.1,
  },
  {
    column: "speed_to_value",
    noteColumn: "speed_note",
    label: "Speed to value",
    hint: "5 = benefit arrives quickly",
    weight: 0.3,
  },
] as const;

// "strategic_alignment" | "benefit_potential" | ...
export type CriterionColumn = (typeof CRITERIA)[number]["column"];

// The scores while the user is choosing them. null = not chosen yet.
export type Scores = Record<CriterionColumn, number | null>;

// Weighted total out of 5, or null if any score is still missing.
// The database works out the same total itself when the row is saved
// (supabase/07_scoring.sql). If the weights change, change them in both places.
export function weightedTotal(scores: Scores): number | null {
  let total = 0;
  for (const criterion of CRITERIA) {
    const score = scores[criterion.column];
    if (score === null) return null;
    total += criterion.weight * score;
  }
  // Round to 2 decimal places, like the database does
  return Math.round(total * 100) / 100;
}

// ---------- Decisions ----------

// The outcomes the decisions table accepts, with the words the user sees.
export const OUTCOME_LABELS: Record<string, string> = {
  accepted: "Accepted",
  needs_information: "More information needed",
  deferred: "Deferred",
  declined: "Declined",
  duplicate: "Duplicate",
  redirected: "Redirected",
  no_build_required: "No build required",
};

// The four ways to close a request (shown after the user clicks "Close").
export const CLOSE_OUTCOMES = [
  "declined",
  "duplicate",
  "redirected",
  "no_build_required",
];

// ---------- Data checks ----------

export const DPIA_OPTIONS = ["Not needed", "Required", "In progress", "Done"];

// Rule: if the request uses personal data, a data protection impact
// assessment (DPIA) is needed, so "Not needed" becomes "Required".
// Any other DPIA status is left as it is.
export function applyDpiaRule(
  personalData: boolean | null,
  dpiaStatus: string,
): string {
  if (personalData === true && dpiaStatus === "Not needed") return "Required";
  return dpiaStatus;
}

// ---------- Errors ----------

// Turns a Supabase error into a message the user can act on.
// The codes are standard PostgreSQL error codes.
export function friendlyError(error: { code?: string; message: string }) {
  if (error.code === "42501") {
    // Blocked by row-level security
    return "You do not have permission to save this. Only the Digital Project Manager can record scores, data checks, scope and decisions.";
  }
  if (error.code === "23514") {
    // A check constraint in the database failed
    return `The database did not accept these values: ${error.message}`;
  }
  if (error.code === "23503") {
    // A foreign key failed, e.g. a reason code that does not match the outcome
    return `A linked value is not valid (for example the reason code does not match the outcome): ${error.message}`;
  }
  return `Could not save: ${error.message}`;
}

// Formats a date or timestamp from the database for people in the UK.
export function formatDate(value: string | null, withTime = false) {
  if (!value) return "–";
  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

// ---------- Styling ----------

// The same look as components/ui/input.tsx, for the native <select> and
// <textarea> elements (the project has no select or textarea component).
export const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";
export const textareaClass =
  "flex min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";
