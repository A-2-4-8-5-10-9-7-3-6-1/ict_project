// Section 1: what was asked for. Read-only.
// Shows the request details, the intake form answers and the estimated benefits.

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Benefit, Opportunity } from "./assessment-screen";

// One "label: value" line. Shows a dash when the answer is empty.
function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="whitespace-pre-wrap">{value || "–"}</dd>
    </div>
  );
}

// Writes the estimate in words, e.g. "96 hours/year, £2,000/year".
// Hours and pounds are for Efficiency and Financial benefits; the other
// categories use a Low/Medium/High rating.
function estimateText(benefit: Benefit) {
  const parts: string[] = [];
  if (benefit.est_hours_per_year !== null)
    parts.push(`${benefit.est_hours_per_year.toLocaleString("en-GB")} hours/year`);
  if (benefit.est_gbp_per_year !== null)
    parts.push(`£${benefit.est_gbp_per_year.toLocaleString("en-GB")}/year`);
  if (benefit.rating) parts.push(`${benefit.rating} rating`);
  return parts.length > 0 ? parts.join(", ") : "No estimate yet";
}

export function RequestDetails({
  opportunity,
  benefits,
}: {
  opportunity: Opportunity;
  benefits: Benefit[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Request details</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Field label="Department" value={opportunity.department} />
          <Field label="Requester" value={opportunity.requester?.full_name ?? null} />
        </dl>
        <dl>
          <Field label="Description" value={opportunity.description} />
        </dl>

        <div>
          <h3 className="font-semibold mb-2">Intake answers</h3>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="How often is the task done?" value={opportunity.how_often} />
            <Field label="How many people are involved?" value={opportunity.people_involved} />
            <Field label="How long does it take each time?" value={opportunity.time_each_time} />
            <Field label="Tools used today" value={opportunity.tools_used} />
          </dl>
        </div>

        <div>
          <h3 className="font-semibold mb-2">Estimated benefits</h3>
          {benefits.length === 0 ? (
            <p className="text-sm text-muted-foreground">No benefits recorded yet.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {benefits.map((benefit) => (
                <li key={benefit.category} className="rounded-md border p-3">
                  <p className="font-medium">
                    {benefit.category}: {estimateText(benefit)}
                  </p>
                  <p className="text-sm">{benefit.description}</p>
                  {benefit.method && (
                    <p className="text-sm text-muted-foreground">
                      How it was worked out: {benefit.method}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
