// Section 7: "Ready for the engineer?"
// Each line comes from the ready_to_build view in the database
// (supabase/07_scoring.sql), so the rules live in one place.

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ReadyToBuild } from "./assessment-screen";

// The view's columns and what they mean, in the order they are shown
const CHECKS: { column: keyof ReadyToBuild; label: string }[] = [
  { column: "decision_accepted", label: "Decision: accepted" },
  { column: "scope_agreed", label: "Scope written" },
  { column: "benefit_and_baseline", label: "Estimated benefit and how it was worked out (baseline)" },
  { column: "owner_and_tester_named", label: "Business owner and tester named" },
  { column: "data_checks_done", label: "Data checks done (personal and financial data answered, DPIA not needed or done)" },
];

export function ReadyChecklist({ ready }: { ready: ReadyToBuild | null }) {
  // Ready only when every check is true
  const allDone = ready !== null && CHECKS.every((check) => ready[check.column]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ready for the engineer?</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {ready === null ? (
          <p className="text-sm text-muted-foreground">Checklist not available.</p>
        ) : (
          <>
            <ul className="flex flex-col gap-2">
              {CHECKS.map((check) => (
                <li key={check.column} className="flex gap-2">
                  {/* ✓ or ✗, with words for screen readers */}
                  <span aria-hidden className={ready[check.column] ? "text-green-600" : "text-red-500"}>
                    {ready[check.column] ? "✓" : "✗"}
                  </span>
                  <span>
                    {check.label}
                    <span className="sr-only">{ready[check.column] ? ": done" : ": not done"}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="font-medium">
              {allDone ? "Ready for the engineer." : "Not ready yet."}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
