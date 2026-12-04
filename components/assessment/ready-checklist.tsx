// "Ready for the engineer?"
// Each line comes from the ready_to_build view in the database
// (supabase/07_scoring.sql), so the rules live in one place.

import { greyTextClass, sectionClass, sectionTitleClass } from "./styles";
import type { ReadyToBuild } from "./assessment-screen";

// The view's columns and what they mean, in the order they are shown
const CHECKS: { column: keyof ReadyToBuild; label: string }[] = [
  { column: "decision_accepted", label: "Decision: approved" },
  { column: "scope_agreed", label: "Scope written" },
  { column: "benefit_and_baseline", label: "Estimated benefit and how it was worked out (baseline)" },
  { column: "owner_and_tester_named", label: "Business owner and tester named" },
  { column: "data_checks_done", label: "Data checks done (personal and financial data answered, DPIA not needed or done)" },
];

export function ReadyChecklist({ ready }: { ready: ReadyToBuild | null }) {
  // Ready only when every check is true
  const allDone = ready !== null && CHECKS.every((check) => ready[check.column]);

  return (
    <section aria-labelledby="ready" className={sectionClass}>
      <h2 id="ready" className={sectionTitleClass}>
        Ready for the engineer?
      </h2>
      {ready === null ? (
        <p className={greyTextClass}>Checklist not available.</p>
      ) : (
        <>
          <ul className="flex flex-col gap-2 text-[#141414]">
            {CHECKS.map((check) => (
              <li key={check.column} className="flex gap-2">
                {/* ✓ or ✗, with words for screen readers */}
                <span
                  aria-hidden
                  className={`font-bold ${ready[check.column] ? "text-[#1E6B30]" : "text-[#A30C05]"}`}
                >
                  {ready[check.column] ? "✓" : "✗"}
                </span>
                <span>
                  {check.label}
                  <span className="sr-only">{ready[check.column] ? ": done" : ": not done"}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="font-semibold text-[#141414]">
            {allDone ? "Ready for the engineer." : "Not ready yet."}
          </p>
        </>
      )}
    </section>
  );
}
