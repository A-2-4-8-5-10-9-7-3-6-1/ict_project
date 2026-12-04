"use client";

// Section 2: score the five PID criteria from 1 to 5.
// The weighted total updates live as the user clicks. "Save scores" adds a
// new row to the assessments table (scores are never edited; re-scoring adds
// a new row and latest_assessments shows the newest).

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CRITERIA,
  type Scores,
  formatDate,
  friendlyError,
  weightedTotal,
} from "@/lib/assessment";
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
    <Card>
      <CardHeader>
        <CardTitle>Score the request</CardTitle>
        <CardDescription>
          Score each criterion from 1 to 5. 5 is always good.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {CRITERIA.map((criterion) => (
          <div key={criterion.column} className="flex flex-col gap-2">
            <div>
              <p className="font-medium">
                {criterion.label}{" "}
                <span className="text-sm text-muted-foreground">
                  (weight {criterion.weight * 100}%)
                </span>
              </p>
              <p className="text-sm text-muted-foreground">{criterion.hint}</p>
            </div>

            {/* Five buttons, 1 to 5. The chosen one is filled in. */}
            <div className="flex gap-2" role="group" aria-label={criterion.label}>
              {[1, 2, 3, 4, 5].map((value) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={scores[criterion.column] === value ? "default" : "outline"}
                  aria-pressed={scores[criterion.column] === value}
                  onClick={() => setScores({ ...scores, [criterion.column]: value })}
                >
                  {value}
                </Button>
              ))}
            </div>

            <Label htmlFor={criterion.noteColumn} className="sr-only">
              Note for {criterion.label}
            </Label>
            <Input
              id={criterion.noteColumn}
              placeholder="Note (optional)"
              value={notes[criterion.noteColumn] ?? ""}
              onChange={(e) => setNotes({ ...notes, [criterion.noteColumn]: e.target.value })}
            />
          </div>
        ))}

        {/* Live total */}
        <div className="rounded-md bg-accent p-4">
          <p className="text-lg font-semibold">
            Total: {total === null ? "score all five to see the total" : `${total.toFixed(2)} out of 5`}
          </p>
          <p className="text-sm">The score helps you decide. You make the decision.</p>
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}
        {message && <p className="text-sm text-green-600">{message}</p>}
        <div>
          <Button type="button" onClick={handleSave} disabled={isSaving}>
            {isSaving ? "Saving..." : "Save scores"}
          </Button>
        </div>

        {/* The newest saved assessment, from the latest_assessments view */}
        <div className="border-t pt-4">
          <h3 className="font-semibold mb-2">Latest saved score</h3>
          {latestAssessment === null ? (
            <p className="text-sm text-muted-foreground">Not scored yet.</p>
          ) : (
            <div className="flex flex-col gap-1 text-sm">
              <p className="text-base font-medium">
                {Number(latestAssessment.total).toFixed(2)} out of 5, saved{" "}
                {formatDate(latestAssessment.assessed_at, true)}
              </p>
              {CRITERIA.map((criterion) => (
                <p key={criterion.column}>
                  {criterion.label}: {latestAssessment[criterion.column]}
                  {latestAssessment[criterion.noteColumn] &&
                    ` – ${latestAssessment[criterion.noteColumn]}`}
                </p>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
