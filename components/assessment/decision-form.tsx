"use client";

// Decision: record what happens to the request.
//   1. Write the reason in plain words (required). The requester will see it.
//      The "common reasons to close" tags add their words to the reason.
//   2. Choose: Approve, Defer, Close or Pause and ask the requester.
//      Close then asks which kind: declined, duplicate, redirected or no build required.
//   3. Choose a reason code (only the codes for that outcome are shown).
//   4. When deferring, choose the date to look at it again.
// Saving adds a row to the decisions table. The database then moves the
// request to the right stage by itself (trigger in supabase/07_scoring.sql),
// so this screen never changes the stage.

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CLOSE_OUTCOMES, OUTCOME_LABELS, friendlyError } from "@/lib/assessment";
import {
  chosenClass,
  clickableTagClass,
  dashedButtonClass,
  errorTextClass,
  greyTextClass,
  inputClass,
  outlineButtonClass,
  primaryButtonClass,
  saveButtonClass,
  sectionClass,
  sectionTitleClass,
  selectClass,
  successTextClass,
  textareaClass,
} from "./styles";
import type { ReasonCode } from "./assessment-screen";

// The four main buttons, in the design's order and style.
// "value" is the outcome saved in the database ("close" is not an outcome
// itself; it opens the second choice, CLOSE_OUTCOMES).
const MAIN_CHOICES = [
  { value: "accepted", label: "Approve", style: primaryButtonClass },
  { value: "deferred", label: "Defer", style: outlineButtonClass },
  { value: "close", label: "Close", style: outlineButtonClass },
  { value: "needs_information", label: "Pause and ask the requester", style: dashedButtonClass },
];

// Clicking one of these adds its words to the reason text
const COMMON_CLOSE_REASONS = [
  "Duplicate",
  "Another team's work",
  "Solved without building",
  "Benefit too small",
  "No owner to test it",
];

export function DecisionForm({
  requestRef,
  reasonCodes,
  onSaved,
}: {
  requestRef: string;
  reasonCodes: ReasonCode[];
  onSaved: () => Promise<void>;
}) {
  const [choice, setChoice] = useState(""); // one of MAIN_CHOICES
  const [closeOutcome, setCloseOutcome] = useState(""); // one of CLOSE_OUTCOMES
  const [reasonCode, setReasonCode] = useState("");
  const [reasonText, setReasonText] = useState("");
  const [revisitOn, setRevisitOn] = useState(""); // "YYYY-MM-DD" from the date input
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // The outcome that will be saved, e.g. "deferred" or "duplicate".
  // Empty while the user has clicked Close but not yet said which kind.
  const outcome = choice === "close" ? closeOutcome : choice;

  // Only the reason codes that belong to the chosen outcome
  const codesForOutcome = reasonCodes.filter((rc) => rc.outcome === outcome);

  // Changing the outcome clears the reason code, because the old code
  // would not belong to the new outcome.
  const chooseMain = (value: string) => {
    setChoice(value);
    setCloseOutcome("");
    setReasonCode("");
    setMessage(null);
  };
  const chooseClose = (value: string) => {
    setCloseOutcome(value);
    setReasonCode("");
  };

  // Adds a common reason to the end of the reason text, as a sentence
  const addReason = (words: string) => {
    const current = reasonText.trim();
    setReasonText(current === "" ? `${words}.` : `${current} ${words}.`);
  };

  const handleSave = async () => {
    setError(null);
    setMessage(null);

    // Check the form before sending it
    if (!outcome) return setError("Please choose a decision.");
    if (!reasonCode) return setError("Please choose a reason code.");
    if (reasonText.trim() === "")
      return setError("Please write the reason. The requester will see it.");
    if (outcome === "deferred" && !revisitOn)
      return setError("Please choose a revisit date when deferring.");

    setIsSaving(true);
    const supabase = createClient();
    // We do NOT send decided_by or decided_at: the database fills them.
    const { error } = await supabase.from("decisions").insert({
      ref: requestRef,
      outcome,
      reason_code: reasonCode,
      reason_text: reasonText.trim(),
      revisit_on: outcome === "deferred" ? revisitOn : null,
    });
    setIsSaving(false);

    if (error) {
      setError(friendlyError(error));
      return;
    }
    // Clear the form for the next decision
    setChoice("");
    setCloseOutcome("");
    setReasonCode("");
    setReasonText("");
    setRevisitOn("");
    setMessage(`Decision saved: ${OUTCOME_LABELS[outcome]}.`);
    await onSaved(); // reload: the stage and history have changed
  };

  return (
    <section aria-labelledby="decision" className={sectionClass}>
      <h2 id="decision" className={sectionTitleClass}>
        Decision
      </h2>

      {/* 1. The reason (required) */}
      <div className="flex flex-col gap-1">
        <label htmlFor="reason-text" className="font-semibold text-[#141414]">
          Reason for your decision (required)
        </label>
        <textarea
          id="reason-text"
          className={textareaClass}
          required
          placeholder="Explain the decision in plain words. The requester will see this."
          value={reasonText}
          onChange={(e) => setReasonText(e.target.value)}
        />
      </div>

      {/* Common reasons: each click adds the words to the reason */}
      <div className="flex flex-col gap-2">
        <p className={greyTextClass}>Common reasons to close (adds to the reason):</p>
        <div className="flex flex-wrap gap-2">
          {COMMON_CLOSE_REASONS.map((words) => (
            <button key={words} type="button" className={clickableTagClass} onClick={() => addReason(words)}>
              {words}
            </button>
          ))}
        </div>
      </div>

      {/* 2. The main choice. The chosen button gets a ring around it. */}
      <div className="flex flex-wrap gap-3">
        {MAIN_CHOICES.map((c) => (
          <button
            key={c.value}
            type="button"
            className={`${c.style} ${choice === c.value ? chosenClass : ""}`}
            aria-pressed={choice === c.value}
            onClick={() => chooseMain(c.value)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* 2b. Only after "Close" - which kind of close? */}
      {choice === "close" && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-[#141414]">Why is it being closed?</p>
          <div className="flex flex-wrap gap-2">
            {CLOSE_OUTCOMES.map((value) => (
              <button
                key={value}
                type="button"
                className={`${outlineButtonClass} ${closeOutcome === value ? chosenClass : ""}`}
                aria-pressed={closeOutcome === value}
                onClick={() => chooseClose(value)}
              >
                {OUTCOME_LABELS[value]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 3-4. Shown once an outcome is known */}
      {outcome && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="reason-code" className="text-sm font-semibold text-[#141414]">
              Reason code
            </label>
            <select
              id="reason-code"
              className={selectClass}
              value={reasonCode}
              onChange={(e) => setReasonCode(e.target.value)}
            >
              <option value="">Choose a reason code</option>
              {codesForOutcome.map((rc) => (
                <option key={rc.code} value={rc.code}>
                  {rc.code}
                </option>
              ))}
            </select>
          </div>

          {outcome === "deferred" && (
            <div className="flex flex-col gap-1">
              <label htmlFor="revisit-on" className="text-sm font-semibold text-[#141414]">
                Revisit on
              </label>
              <input
                id="revisit-on"
                type="date"
                required
                className={inputClass}
                value={revisitOn}
                onChange={(e) => setRevisitOn(e.target.value)}
              />
            </div>
          )}
        </div>
      )}

      {error && <p className={errorTextClass}>{error}</p>}
      {message && <p className={successTextClass}>{message}</p>}
      <div>
        <button type="button" className={saveButtonClass} onClick={handleSave} disabled={isSaving || !outcome}>
          {isSaving ? "Saving..." : "Save decision"}
        </button>
      </div>
    </section>
  );
}
