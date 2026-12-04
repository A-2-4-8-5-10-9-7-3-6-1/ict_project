// Section 6: every decision recorded for this request, newest first.
// Read-only: the database does not allow decisions to be edited or deleted.

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OUTCOME_LABELS, formatDate } from "@/lib/assessment";
import type { Decision } from "./assessment-screen";

export function DecisionHistory({ decisions }: { decisions: Decision[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Decision history</CardTitle>
      </CardHeader>
      <CardContent>
        {decisions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No decisions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="py-2 pr-4">Outcome</th>
                  <th className="py-2 pr-4">Reason code</th>
                  <th className="py-2 pr-4">Reason</th>
                  <th className="py-2 pr-4">Decided by</th>
                  <th className="py-2">When</th>
                </tr>
              </thead>
              <tbody>
                {decisions.map((d) => (
                  <tr key={d.id} className="border-b align-top">
                    <td className="py-2 pr-4">
                      {OUTCOME_LABELS[d.outcome] ?? d.outcome}
                      {d.revisit_on && (
                        <span className="block text-muted-foreground">
                          Revisit {formatDate(d.revisit_on)}
                        </span>
                      )}
                    </td>
                    <td className="py-2 pr-4">{d.reason_code}</td>
                    <td className="py-2 pr-4 whitespace-pre-wrap">{d.reason_text}</td>
                    <td className="py-2 pr-4">{d.decider?.full_name ?? "–"}</td>
                    <td className="py-2">{formatDate(d.decided_at, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
