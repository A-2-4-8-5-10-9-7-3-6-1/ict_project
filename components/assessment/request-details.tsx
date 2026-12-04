// Read-only parts of the screen: what was asked for.
//   RequestSummary    - details in two columns, the DPIA box, "What the requester told us"
//   EstimatedBenefits - the estimated benefits

import {
  greyTextClass,
  sectionClass,
  sectionTitleClass,
  tagClass,
  warningBoxClass,
} from "./styles";
import type { Benefit, Opportunity } from "./assessment-screen";

// One "label / value" pair in the details grid. Shows a dash when empty.
function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className={greyTextClass}>{label}</dt>
      <dd className="text-[#141414]">{value || "–"}</dd>
    </div>
  );
}

export function RequestSummary({
  opportunity,
  benefits,
}: {
  opportunity: Opportunity;
  benefits: Benefit[];
}) {
  // Category: the benefit categories recorded for this request,
  // e.g. "Efficiency, Risk reduction". Empty text = none recorded yet.
  const categories = benefits.map((benefit) => benefit.category).join(", ");

  // The intake answers become small tags. Empty answers are left out.
  const answers = [
    { label: "How often", value: opportunity.how_often },
    { label: "People", value: opportunity.people_involved },
    { label: "Time each time", value: opportunity.time_each_time },
    { label: "Tools", value: opportunity.tools_used },
  ].filter((answer) => answer.value);

  return (
    <>
      {/* Details in two columns */}
      <dl className="grid grid-cols-2 gap-x-8 gap-y-3">
        <Detail label="Requester" value={opportunity.requester?.full_name ?? null} />
        <Detail label="Business area" value={opportunity.department} />
        <Detail label="Business owner" value={opportunity.business_owner?.full_name || "Not named yet"} />
        <Detail label="Engineer" value={opportunity.engineer?.full_name || "Not assigned yet"} />
        <Detail label="Category" value={categories || "Not set yet"} />
        <Detail label="Jira" value={opportunity.jira_key || "Not created yet"} />
      </dl>

      {/* Yellow box when the request uses personal data (saved answer) */}
      {opportunity.personal_data === true && (
        <div className={warningBoxClass}>
          <p className="font-semibold">Personal data</p>
          <p>Needs a data protection impact assessment (DPIA) before it is built.</p>
          <p className="mt-1">DPIA status: {opportunity.dpia_status}</p>
        </div>
      )}

      <section aria-labelledby="told-us" className={sectionClass}>
        <h2 id="told-us" className={sectionTitleClass}>
          What the requester told us
        </h2>
        <p className="whitespace-pre-wrap text-[#141414]">{opportunity.description}</p>
        {answers.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {answers.map((answer) => (
              <li key={answer.label} className={tagClass}>
                {answer.label}: {answer.value}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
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
  return parts.length > 0 ? `${parts.join(", ")} (estimated)` : "No estimate yet";
}

export function EstimatedBenefits({ benefits }: { benefits: Benefit[] }) {
  return (
    <section aria-labelledby="benefits" className={sectionClass}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="benefits" className={sectionTitleClass}>
          Estimated benefit
        </h2>
        <p className={greyTextClass}>Recorded now. Actual is checked after go-live.</p>
      </div>
      {benefits.length === 0 ? (
        <p className={greyTextClass}>No benefits recorded yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {/* One bordered row per benefit: category on the left, estimate on the right */}
          {benefits.map((benefit) => (
            <li
              key={benefit.category}
              className="grid gap-1 rounded-md border border-[#767676] p-3 sm:grid-cols-[10rem_1fr]"
            >
              <p className="font-semibold text-[#141414]">{benefit.category}</p>
              <div className="text-[#141414]">
                <p>{estimateText(benefit)}</p>
                <p className="text-sm">{benefit.description}</p>
                {benefit.method && (
                  <p className={greyTextClass}>How it was worked out: {benefit.method}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
