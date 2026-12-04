"use client";

// Section 5: record a decision.
//   1. Choose: Accept, Ask the requester for more information, Defer or Close.
//      Close then asks which kind: declined, duplicate, redirected or no build required.
//   2. Choose a reason code (only the codes for that outcome are shown).
//   3. Write the reason in plain words. The requester will see it.
//   4. When deferring, choose the date to look at it again.
// Saving adds a row to the decisions table. The database then moves the
// request to the right stage by itself (trigger in supabase/07_scoring.sql),
// so this screen never changes the stage.

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CLOSE_OUTCOMES,
  OUTCOME_LABELS,
  friendlyError,
  selectClass,
  textareaClass,
} from "@/lib/assessment";
import type { ReasonCode } from "./assessment-screen";

// The four main buttons. "close" is not an outcome itself; it opens the
// second choice (CLOSE_OUTCOMES).
const MAIN_CHOICES = [
  { value: "accepted", label: "Accept" },
  { value: "needs_information", label: "Ask the requester for more information" },
  { value: "deferred", label: "Defer" },
  { value: "close", label: "Close" },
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
    <Card>
      <CardHeader>
        <CardTitle>Record a decision</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {/* Step 1: the main choice */}
        <div className="flex flex-wrap gap-2">
          {MAIN_CHOICES.map((c) => (
            <Button
              key={c.value}
              type="button"
              variant={choice === c.value ? "default" : "outline"}
              aria-pressed={choice === c.value}
              onClick={() => chooseMain(c.value)}
            >
              {c.label}
            </Button>
          ))}
        </div>

        {/* Step 1b: only after "Close" - which kind of close? */}
        {choice === "close" && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">Why is it being closed?</p>
            <div className="flex flex-wrap gap-2">
              {CLOSE_OUTCOMES.map((value) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={closeOutcome === value ? "default" : "outline"}
                  aria-pressed={closeOutcome === value}
                  onClick={() => chooseClose(value)}
                >
                  {OUTCOME_LABELS[value]}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Steps 2-4: shown once an outcome is known */}
        {outcome && (
          <>
            <div className="grid gap-2">
              <Label htmlFor="reason-code">Reason code</Label>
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

            <div className="grid gap-2">
              <Label htmlFor="reason-text">Reason (the requester will see this)</Label>
              <textarea
                id="reason-text"
                className={textareaClass}
                required
                value={reasonText}
                onChange={(e) => setReasonText(e.target.value)}
              />
            </div>

            {outcome === "deferred" && (
              <div className="grid gap-2 max-w-xs">
                <Label htmlFor="revisit-on">Revisit on</Label>
                <Input
                  id="revisit-on"
                  type="date"
                  required
                  value={revisitOn}
                  onChange={(e) => setRevisitOn(e.target.value)}
                />
              </div>
            )}
          </>
        )}

        {error && <p className="text-sm text-red-500">{error}</p>}
        {message && <p className="text-sm text-green-600">{message}</p>}
        <div>
          <Button type="button" onClick={handleSave} disabled={isSaving || !outcome}>
            {isSaving ? "Saving..." : "Save decision"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
