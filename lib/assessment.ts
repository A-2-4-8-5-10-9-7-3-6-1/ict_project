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

export type CriterionColumn = (typeof CRITERIA)[number]["column"];

export type Scores = Record<CriterionColumn, number | null>;

export function weightedTotal(scores: Scores): number | null {
  let total = 0;
  for (const criterion of CRITERIA) {
    const score = scores[criterion.column];
    if (score === null) return null;
    total += criterion.weight * score;
  }

  return Math.round(total * 100) / 100;
}

export const OUTCOME_LABELS: Record<string, string> = {
  accepted: "Approved", // the button says "Approve"
  needs_information: "More information needed",
  deferred: "Deferred",
  declined: "Declined",
  duplicate: "Duplicate",
  redirected: "Redirected",
  no_build_required: "No build required",
};

export const CLOSE_OUTCOMES = [
  "declined",
  "duplicate",
  "redirected",
  "no_build_required",
];

export const DPIA_OPTIONS = ["Not needed", "Required", "In progress", "Done"];

export function applyDpiaRule(
  personalData: boolean | null,
  dpiaStatus: string,
): string {
  if (personalData === true && dpiaStatus === "Not needed") return "Required";
  return dpiaStatus;
}

export function friendlyError(error: { code?: string; message: string }) {
  if (error.code === "42501") {
    return "You do not have permission to save this. Only the Digital Project Manager can record scores, data checks, scope and decisions.";
  }
  if (error.code === "23514") {
    return `The database did not accept these values: ${error.message}`;
  }
  if (error.code === "23503") {
    return `A linked value is not valid (for example the reason code does not match the outcome): ${error.message}`;
  }
  return `Could not save: ${error.message}`;
}

export function formatDate(value: string | null, withTime = false) {
  if (!value) return "–";
  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}
