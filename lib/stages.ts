// The six agreed stage names, exactly as in the database's stages table.
// Use these instead of typing a stage name by hand (team build rules).
// This is the same list as STAGES in lib/pipeline.ts on the pipeline board
// branch (laf-41), so the two can be joined into one when both are merged.

export const STAGES = [
  "Review",
  "In progress",
  "Live",
  "Paused",
  "Deferred",
  "Closed",
] as const;

export type Stage = (typeof STAGES)[number];

// Short names for each one, so code reads like the words on the screen
export const [REVIEW, IN_PROGRESS, LIVE, PAUSED, DEFERRED, CLOSED] = STAGES;
