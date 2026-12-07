// History: every decision recorded for this request, newest first.
// Read-only: the database does not allow decisions to be edited or deleted.

import { OUTCOME_LABELS, formatDate } from "@/lib/assessment";
import { greyTextClass, sectionClass, sectionTitleClass } from "./styles";
import type { Decision } from "./assessment-screen";

export function DecisionHistory({ decisions }: { decisions: Decision[] }) {
  return (
    <section aria-labelledby="history" className={sectionClass}>
      <h2 id="history" className={sectionTitleClass}>
        History
      </h2>
      {decisions.length === 0 ? (
        <p className={greyTextClass}>No decisions yet.</p>
      ) : (
        <ol className="flex flex-col gap-3 text-[#141414]">
          {/* One entry per decision: when, outcome, who, reason code, then the reason */}
          {decisions.map((d) => (
            <li key={d.id}>
              <p>
                <span className="text-[#5E5E5E]">{formatDate(d.decided_at, true)}</span>{" "}
                <span className="font-semibold">{OUTCOME_LABELS[d.outcome] ?? d.outcome}</span>{" "}
                by {d.decider?.full_name ?? "–"}{" "}
                <span className="text-xs text-[#5E5E5E]">({d.reason_code})</span>
              </p>
              <p className="whitespace-pre-wrap text-sm">{d.reason_text}</p>
              {d.revisit_on && (
                <p className={greyTextClass}>Revisit on {formatDate(d.revisit_on)}</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
