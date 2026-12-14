"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { RolePage } from "@/components/store/app-frame";
import { useStore } from "@/components/store/store-provider";
import { AssessmentForm, DataChecks, EstimatedBenefits } from "@/components/assessment/assessment-form";
import { DecisionForm } from "@/components/decision/decision-form";
import { chipBase, STAGE_CHIP_CLASS } from "@/components/requester/styles";
import { OUTCOME_WORDS, formatDate } from "@/lib/requests";
import { similarRequests } from "@/lib/similar";
import { assessmentFor, decisionsFor, personName, visibleToTeam } from "@/lib/store/views";

export default function RequestPage() {
  return (
    <Suspense fallback={null}>
      <RequestPageInner />
    </Suspense>
  );
}

function RequestPageInner() {
  const { data } = useStore();
  const params = useParams<{ ref: string }>();
  const ref = decodeURIComponent(params.ref).toUpperCase();

  return (
    <RolePage roles={["dpm", "triage", "engineer"]} active="/pipeline" message="This page is for the AI Foundry team.">
      {(me) => {
        const item = visibleToTeam(data, me.role, me.person.id).find((o) => o.ref === ref);
        if (!item) return <p role="status">We couldn&apos;t find {ref}, or you don&apos;t have access to it.</p>;
        const requester = data.people.find((p) => p.id === item.requester_id);
        const assessment = assessmentFor(data, item.ref);
        const similar = similarRequests(item, data.opportunities).slice(0, 3);
        const canDecide = me.role === "dpm" && ["Review", "Paused"].includes(item.stage);
        const facts = [item.how_often && `How often: ${item.how_often}`, item.people_involved && `People: ${item.people_involved}`,
          item.time_each_time && `Time: ${item.time_each_time}`, item.tools_used && `Tools: ${item.tools_used}`,
          item.deadline_note && `Deadline: ${item.deadline_note}`].filter(Boolean) as string[];

        return (
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
            <Link href="/pipeline" className="text-sm text-[#3A2658] underline underline-offset-4">← Back to the pipeline</Link>
            <header className="flex flex-col gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#4A4A4A]">{item.stage} · Ref {item.ref}{item.source === "Hackathon" ? ` · ${item.source_note ?? "Hackathon"}` : ""}</p>
              <h1 className="text-3xl font-bold">{item.title}</h1>
              <p className="flex flex-wrap items-center gap-2">
                <span className={`${chipBase} ${STAGE_CHIP_CLASS[item.stage]}`}>{item.stage}</span>
                {item.status_detail && <span className="text-sm text-[#4A4A4A]">{item.status_detail}</span>}
                {assessment?.escalated && <span className={`${chipBase} border-[#842C7E] bg-[#F5E9F4] text-[#842C7E]`}>Escalated to Director</span>}
                {assessment?.sent_to_panel && <span className={`${chipBase} border-[#3A2658] bg-[#EFEBF5] text-[#3A2658]`}>On the triage agenda</span>}
              </p>
            </header>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-[#5E5E5E]">Requester</dt><dd>{requester?.full_name}{requester?.department ? `, ${requester.department}` : ""}</dd></div>
              <div><dt className="text-[#5E5E5E]">Business area</dt><dd>{item.department}</dd></div>
              <div><dt className="text-[#5E5E5E]">Business owner</dt><dd>{personName(data, item.business_owner_id) ?? "Not named yet"}</dd></div>
              <div><dt className="text-[#5E5E5E]">Engineer</dt><dd>{personName(data, item.engineer_id) ?? "Not assigned"}</dd></div>
              <div><dt className="text-[#5E5E5E]">Submitted</dt><dd>{formatDate(item.submitted_on)}</dd></div>
              <div><dt className="text-[#5E5E5E]">Jira</dt><dd>{item.jira_key ?? "Created when approved"}</dd></div>
            </dl>

            {me.role === "dpm" ? <DataChecks item={item} /> : (
              <p className="rounded-md bg-[#F4F4F4] p-4 text-sm">Data: personal {item.personal_data === null ? "not sure" : item.personal_data ? "yes" : "no"} · financial {item.financial_data ? "yes" : "no"} · DPIA {item.dpia_status.toLowerCase()}{item.is_restricted ? " · restricted" : ""}</p>
            )}

            <section aria-labelledby="told-us" className="flex flex-col gap-3 border-t border-[#C4C4C4] pt-6">
              <h2 id="told-us" className="text-lg font-bold">What the requester told us</h2>
              <p className="whitespace-pre-line">{item.description}</p>
              {facts.length > 0 && (
                <ul className="flex flex-wrap gap-2">{facts.map((f) => <li key={f} className={`${chipBase} border-[#8A8A8A] bg-white text-[#141414]`}>{f}</li>)}</ul>
              )}
            </section>

            {similar.length > 0 && item.stage === "Review" && (
              <section aria-labelledby="dup-heading" className="flex flex-col gap-3 rounded-md border border-[#3A2658] bg-[#EFEBF5] p-5">
                <h2 id="dup-heading" className="text-lg font-bold">This may be a duplicate</h2>
                <p className="text-sm">These requests look similar. Compare them, then decide: close it as a Duplicate, or carry on with the review.</p>
                <ul className="grid gap-3 md:grid-cols-2">
                  {similar.map((o) => (
                    <li key={o.ref} className="rounded-md border border-[#8A8A8A] bg-white p-4 text-sm">
                      <p className="text-xs font-semibold text-[#4A4A4A]">POSSIBLE MATCH · {o.ref}</p>
                      <p className="mt-1 font-semibold">{o.title}</p>
                      <p className="mt-1"><span className={`${chipBase} ${STAGE_CHIP_CLASS[o.stage]}`}>{o.stage}</span></p>
                      <p className="mt-2 text-[#4A4A4A]">{o.description.slice(0, 160)}{o.description.length > 160 ? "…" : ""}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {me.role === "dpm" && ["Review", "Paused"].includes(item.stage) && <AssessmentForm key={`a-${item.ref}`} item={item} />}
            {me.role === "dpm" && <EstimatedBenefits item={item} />}

            {canDecide && (
              <section aria-labelledby="decide-heading" className="flex flex-col gap-3 border-t border-[#C4C4C4] pt-6">
                <div className="flex items-baseline justify-between">
                  <h2 id="decide-heading" className="text-lg font-bold">Decide now</h2>
                  <span className="text-sm text-[#4A4A4A]">For fast-track or clear cases. Otherwise send it to the triage panel.</span>
                </div>
                <DecisionForm key={`d-${item.ref}`} item={item} suggested={assessment?.recommendation ?? null} />
              </section>
            )}
            {(item.stage === "In progress" || item.stage === "Live") && (
              <Link href={`/pipeline/${item.ref}/delivery`} className="text-sm font-semibold text-[#3A2658] underline underline-offset-4">Open delivery and go-live check →</Link>
            )}

            <section aria-labelledby="history-heading" className="flex flex-col gap-2 border-t border-[#C4C4C4] pt-6">
              <h2 id="history-heading" className="text-lg font-bold">History</h2>
              <ul className="flex flex-col gap-1 text-sm">
                <li>{formatDate(item.submitted_on)}: submitted by {requester?.full_name}</li>
                {decisionsFor(data, item.ref).map((d) => (
                  <li key={d.id}>
                    {formatDate(d.decided_at)}: {OUTCOME_WORDS[d.outcome]} by {d.panel?.length ? `the triage panel (${d.panel.join(", ")})` : personName(data, d.decided_by)}. {d.reason_text}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        );
      }}
    </RolePage>
  );
}
