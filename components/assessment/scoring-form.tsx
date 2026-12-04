"use client";

// "Assessment: the 5 PID criteria". Each criterion is scored from 1 to 5.
// The weighted total ("Overall") updates live as the user chooses scores.
// "Save scores" adds a new row to the assessments table (scores are never
// edited; re-scoring adds a new row and latest_assessments shows the newest).

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  CRITERIA,
  type Scores,
  formatDate,
  friendlyError,
  weightedTotal,
} from "@/lib/assessment";
import {
  errorTextClass,
  greyTextClass,
  inputClass,
  saveButtonClass,
  scoreBoxClass,
  sectionClass,
  sectionTitleClass,
  successTextClass,
} from "./styles";
import type { Assessment } from "./assessment-screen";

// Starting values: nothing scored yet, all notes empty
const EMPTY_SCORES: Scores = {
  strategic_alignment: null,
  benefit_potential: null,
  complexity: null,
  resource_requirements: null,
  speed_to_value: null,
};
const EMPTY_NOTES: Record<string, string> = {};

// The criteria with the biggest weight get "weighs most" under their name
const HIGHEST_WEIGHT = Math.max(...CRITERIA.map((criterion) => criterion.weight));

export function ScoringForm({
  requestRef,
  latestAssessment,
  onSaved,
}: {
  requestRef: string;
  latestAssessment: Assessment | null;
  onSaved: () => Promise<void>;
}) {
  const [scores, setScores] = useState<Scores>(EMPTY_SCORES);
  const [notes, setNotes] = useState<Record<string, string>>(EMPTY_NOTES);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Worked out on every render, so it is always "live"
  const total = weightedTotal(scores);

  const handleSave = async () => {
    setError(null);
    setMessage(null);
    if (total === null) {
      setError("Please give all five criteria a score from 1 to 5.");
      return;
    }

    // Build the row to insert: ref, the five scores and the five notes.
    // We do NOT send total, assessed_by or assessed_at: the database fills them.
    const row: Record<string, string | number | null> = { ref: requestRef };
    for (const criterion of CRITERIA) {
      row[criterion.column] = scores[criterion.column];
      const note = (notes[criterion.noteColumn] ?? "").trim();
      row[criterion.noteColumn] = note === "" ? null : note;
    }

    setIsSaving(true);
    const supabase = createClient();
    const { error } = await supabase.from("assessments").insert(row);
    setIsSaving(false);

    if (error) {
      setError(friendlyError(error));
      return;
    }
    setScores(EMPTY_SCORES);
    setNotes(EMPTY_NOTES);
    setMessage("Scores saved.");
    await onSaved(); // reload the screen so "Latest saved score" updates
  };

  return (
    <section aria-labelledby="assessment" className={sectionClass}>
      <div>
        <h2 id="assessment" className={sectionTitleClass}>
          Assessment: the 5 PID criteria
        </h2>
        <p className={greyTextClass}>Score each from 1 to 5. 5 is always good.</p>
      </div>

      {/* One row per criterion: name | score box | note */}
      <div className="flex flex-col gap-4">
        {CRITERIA.map((criterion) => (
          <div
            key={criterion.column}
            className="grid items-start gap-2 sm:grid-cols-[13rem_4rem_1fr] sm:gap-4"
          >
            <div>
              <label htmlFor={criterion.column} className="font-semibold text-[#141414]">
                {criterion.label}
              </label>
              {criterion.weight === HIGHEST_WEIGHT && (
                <p className={greyTextClass}>weighs most</p>
              )}
              <p className="text-xs text-[#5E5E5E]">{criterion.hint}</p>
            </div>

            {/* The small score box. "–" means not scored yet. */}
            <select
              id={criterion.column}
              className={scoreBoxClass}
              value={scores[criterion.column] ?? ""}
              onChange={(e) =>
                setScores({
                  ...scores,
                  [criterion.column]: e.target.value === "" ? null : Number(e.target.value),
                })
              }
            >
              <option value="">–</option>
              {[1, 2, 3, 4, 5].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>

            <input
              aria-label={`Note for ${criterion.label}`}
              className={inputClass}
              placeholder="Note (optional)"
              value={notes[criterion.noteColumn] ?? ""}
              onChange={(e) => setNotes({ ...notes, [criterion.noteColumn]: e.target.value })}
            />
          </div>
        ))}
      </div>

      {/* Grey "Overall" box with the live total */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[#F4F4F4] p-4">
        <p className="font-semibold text-[#141414]" aria-live="polite">
          Overall: {total === null ? "score all five to see it" : `${total.toFixed(2)} out of 5`}
        </p>
        <p className="text-sm text-[#141414]">
          The score helps you decide and explain. You make the decision.
        </p>
      </div>

      {error && <p className={errorTextClass}>{error}</p>}
      {message && <p className={successTextClass}>{message}</p>}
      <div>
        <button type="button" className={saveButtonClass} onClick={handleSave} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save scores"}
        </button>
      </div>

      {/* The newest saved assessment, from the latest_assessments view */}
      <div className="text-sm text-[#141414]">
        <h3 className="font-semibold">Latest saved score</h3>
        {latestAssessment === null ? (
          <p className={greyTextClass}>Not scored yet.</p>
        ) : (
          <>
            <p>
              {Number(latestAssessment.total).toFixed(2)} out of 5, saved{" "}
              {formatDate(latestAssessment.assessed_at, true)}
            </p>
            <ul className="mt-1 flex flex-col gap-0.5">
              {CRITERIA.map((criterion) => (
                <li key={criterion.column}>
                  {criterion.label}: {latestAssessment[criterion.column]}
                  {latestAssessment[criterion.noteColumn] && (
                    <span className="text-[#5E5E5E]"> – {latestAssessment[criterion.noteColumn]}</span>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
