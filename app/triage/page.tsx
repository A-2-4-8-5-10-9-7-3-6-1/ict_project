"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RolePage } from "@/components/store/app-frame";
import { useStore } from "@/components/store/store-provider";
import { DecisionForm } from "@/components/decision/decision-form";
import { chipBase } from "@/components/requester/styles";
import { CRITERIA, OUTCOME_LABELS, weightedTotal, type Scores as UiScores } from "@/lib/assessment";
import { OUTCOME_WORDS, formatDate } from "@/lib/requests";
import { similarRequests } from "@/lib/similar";
import { personName } from "@/lib/store/views";
import type { Assessment, Data, Opportunity, Scores } from "@/lib/store/types";

type Tab = "decide" | "escalated" | "decided";
const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F]";

export default function TriagePage() {
  return (
    <Suspense fallback={null}>
      <RolePage roles={["triage", "dpm"]} active="/triage" message="The triage meeting is for the triage panel and the Digital Project Manager.">
        {(me) => <Meeting canDecide={me.role === "triage" || me.role === "dpm"} />}
      </RolePage>
    </Suspense>
  );
}

type AgendaItem = { o: Opportunity; a: Assessment; score: number | null };

function agenda(data: Data): AgendaItem[] {
  return data.assessments
    .map((a) => ({ a, o: data.opportunities.find((o) => o.ref === a.ref)! }))
    .filter(({ o }) => o && ["Review", "Paused"].includes(o.stage))
    .map(({ a, o }) => ({ a, o, score: weightedTotal(a.scores as UiScores) }))
    .sort((x, y) => (y.score ?? 0) - (x.score ?? 0));
}

function Meeting({ canDecide }: { canDecide: boolean }) {
  const { data } = useStore();
  const params = useSearchParams();
  const tab: Tab = params.get("tab") === "escalated" || params.get("tab") === "decided" ? (params.get("tab") as Tab) : "decide";
  const all = agenda(data);
  const toDecide = all.filter((x) => x.a.sent_to_panel && !x.a.escalated);
  const escalated = all.filter((x) => x.a.escalated);
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const decided = data.decisions.filter((d) => d.panel?.length && d.decided_at >= weekAgo).sort((a, b) => b.decided_at.localeCompare(a.decided_at));
  const listed = tab === "decide" ? toDecide : tab === "escalated" ? escalated : [];
  const chosen = listed.find((x) => x.o.ref === params.get("ref")?.toUpperCase()) ?? listed[0] ?? null;
  const tabs: [Tab, string, number][] = [["decide", "To decide", toDecide.length], ["escalated", "Escalated", escalated.length], ["decided", "Decided this week", decided.length]];

  return (
    <div className="grid w-full gap-10 lg:grid-cols-[470px_minmax(0,1fr)]">
      <section aria-labelledby="meeting-heading" className="flex flex-col gap-4">
        <h1 id="meeting-heading" className="text-3xl font-bold">Triage meeting</h1>
        <p className="text-[#4A4A4A]">Requests the Digital Project Manager has assessed and sent to the panel. You make the decision; the score only helps.</p>
        <nav aria-label="Agenda" className="flex flex-wrap gap-2">
          {tabs.map(([key, label, n]) => (
            <Link key={key} href={`/triage?tab=${key}`} aria-current={tab === key ? "true" : undefined}
              className={`rounded-full border px-4 py-1 text-sm font-medium ${focusRing} ${tab === key ? "border-[#3A2658] bg-[#3A2658] text-white" : "border-[#767676]"}`}>
              {label} ({n})
            </Link>
          ))}
        </nav>
        {tab !== "decided" ? (
          <>
            <p className="text-xs font-bold uppercase tracking-wide text-[#4A4A4A]">Agenda · highest score first</p>
            {listed.length === 0 && <p className="text-sm text-[#4A4A4A]">Nothing on the agenda. The Digital Project Manager sends requests here from the pipeline.</p>}
            <ol className="flex flex-col gap-3">
              {listed.map((x, i) => (
                <li key={x.o.ref}>
                  <Link href={`/triage?tab=${tab}&ref=${x.o.ref}`} aria-current={chosen?.o.ref === x.o.ref ? "true" : undefined}
                    className={`flex gap-3 rounded-md border p-4 ${focusRing} ${chosen?.o.ref === x.o.ref ? "border-2 border-[#3A2658] bg-[#EFEBF5]" : "border-[#8A8A8A] hover:bg-[#F4F4F4]"}`}>
                    <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#3A2658] text-sm font-bold text-white">{i + 1}</span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex justify-between gap-3">
                        <span className="font-semibold">{x.o.title}</span>
                        <span className="shrink-0 text-right font-bold text-[#3A2658]">{x.score?.toFixed(1) ?? "–"}<span className="block text-xs font-normal text-[#4A4A4A]">score</span></span>
                      </span>
                      <span className="text-sm text-[#4A4A4A]">{x.o.ref} · {x.o.department}</span>
                      {x.a.recommendation && <span className={`${chipBase} w-fit border-[#8A8A8A] bg-white text-[#141414]`}>DPM recommends: {OUTCOME_LABELS[x.a.recommendation.outcome]}</span>}
                      <span className="flex flex-wrap gap-1">
                        {x.o.personal_data !== false && <span className={`${chipBase} border-[#B8860B] bg-[#FCEFCB] text-[#141414]`}>Personal data{x.o.dpia_status !== "Not needed" ? `: DPIA ${x.o.dpia_status.toLowerCase()}` : ""}</span>}
                        {x.a.fast_track && <span className={`${chipBase} border-[#3A2658] bg-[#EFEBF5] text-[#3A2658]`}>Fast track</span>}
                        {similarRequests(x.o, data.opportunities).length > 0 && <span className={`${chipBase} border-[#3A2658] bg-white text-[#3A2658]`}>Possible duplicate</span>}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <ul className="flex flex-col gap-2">
            {decided.length === 0 && <li className="text-sm text-[#4A4A4A]">No panel decisions in the last 7 days.</li>}
            {decided.map((d) => (
              <li key={d.id} className="rounded-md border border-[#8A8A8A] p-3 text-sm">
                <p className="font-semibold">{d.ref}: {data.opportunities.find((o) => o.ref === d.ref)?.title}</p>
                <p>{OUTCOME_WORDS[d.outcome]} on {formatDate(d.decided_at)}. {d.reason_text}</p>
                <p className="text-[#4A4A4A]">Present: {d.panel?.join(", ")}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {chosen && tab !== "decided" && <AgendaDetail key={chosen.o.ref} item={chosen} canDecide={canDecide} next={listed[listed.indexOf(chosen) + 1]?.o.ref} tab={tab} />}
    </div>
  );
}

function AgendaDetail({ item, canDecide, next, tab }: { item: AgendaItem; canDecide: boolean; next?: string; tab: Tab }) {
  const { data } = useStore();
  const { o, a, score } = item;
  const requester = data.people.find((p) => p.id === o.requester_id);
  const benefits = data.benefits.filter((b) => b.ref === o.ref);
  const facts = [o.how_often && `How often: ${o.how_often}`, o.people_involved && `People: ${o.people_involved}`,
    o.time_each_time && `Time: ${o.time_each_time}`, o.tools_used && `Tools: ${o.tools_used}`].filter(Boolean) as string[];

  return (
    <section aria-labelledby="item-heading" className="flex flex-col gap-5 lg:border-l lg:border-[#C4C4C4] lg:pl-10">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#4A4A4A]">{o.stage} · Ref {o.ref} · Assessed {formatDate(a.assessed_at)}</p>
      <h2 id="item-heading" className="text-3xl font-bold">{o.title}</h2>
      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div><dt className="text-[#5E5E5E]">Requester</dt><dd>{requester?.full_name}{requester?.department ? `, ${requester.department}` : ""}</dd></div>
        <div><dt className="text-[#5E5E5E]">Assessed by</dt><dd>{personName(data, a.assessed_by) ?? "Digital Project Manager"}</dd></div>
        <div><dt className="text-[#5E5E5E]">Business owner (proposed)</dt><dd>{personName(data, o.business_owner_id) ?? "Not named yet"}</dd></div>
        <div><dt className="text-[#5E5E5E]">Engineer advice</dt><dd>{a.feasibility || "None yet"}</dd></div>
      </dl>

      <div className="flex flex-col gap-2 border-t border-[#C4C4C4] pt-5">
        <h3 className="text-lg font-bold">What the requester told us</h3>
        <p className="whitespace-pre-line">{o.description}</p>
        {facts.length > 0 && <ul className="flex flex-wrap gap-2">{facts.map((f) => <li key={f} className={`${chipBase} border-[#8A8A8A] bg-white text-[#141414]`}>{f}</li>)}</ul>}
      </div>

      <div className="flex flex-col gap-3 border-t border-[#C4C4C4] pt-5">
        <div className="flex items-baseline justify-between">
          <h3 className="text-lg font-bold">Assessment: the 5 PID criteria</h3>
          <span className="text-sm text-[#4A4A4A]">Scored by the Digital Project Manager</span>
        </div>
        <ul className="flex flex-col gap-2">
          {CRITERIA.map((c) => {
            const v = a.scores[c.column as keyof Scores];
            return (
              <li key={c.column} className="grid grid-cols-[200px_50px_1fr_50px] items-center gap-3 text-sm">
                <span className="font-semibold">{c.label}</span>
                <span className="text-[#4A4A4A]">{Math.round(c.weight * 100)}%</span>
                <span aria-hidden="true" className="h-3 rounded-full bg-[#F4F4F4]"><span className="block h-3 rounded-full bg-[#3A2658]" style={{ width: `${((v ?? 0) / 5) * 100}%` }} /></span>
                <span className="text-right font-semibold">{v ?? "–"} / 5</span>
              </li>
            );
          })}
        </ul>
        <p className="rounded-md bg-[#F4F4F4] p-4"><strong>Weighted score: {score === null ? "not complete" : `${score.toFixed(1)} out of 5`}</strong><span className="ml-2 text-sm text-[#4A4A4A]">Benefit and speed to value weigh most.</span></p>
        {benefits.length > 0 && (
          <p className="text-sm">Estimated benefit: {benefits.map((b) => (b.est_hours_per_year !== null ? `${b.est_hours_per_year} staff hours a year` : b.est_gbp_per_year !== null ? `£${b.est_gbp_per_year} a year` : `${b.category}: ${b.description}`)).join("; ")}</p>
        )}
      </div>

      {a.recommendation && (
        <div className="rounded-md border border-[#3A2658] bg-[#EFEBF5] p-4">
          <p className="font-semibold">Digital Project Manager recommends: {OUTCOME_LABELS[a.recommendation.outcome]}</p>
          <p className="mt-1 text-sm text-[#4A4A4A]">&ldquo;{a.recommendation.reason_text}&rdquo;</p>
        </div>
      )}
      {o.personal_data !== false && (
        <div className="rounded-md border border-[#B8860B] bg-[#FCEFCB] p-4">
          <p className="font-semibold">{o.personal_data === null ? "Personal data: not sure yet" : "Personal data"}</p>
          <p className="mt-1 text-sm">If approved, a data protection impact assessment must be done before anything is built. DPIA: {o.dpia_status.toLowerCase()}.</p>
        </div>
      )}

      {canDecide && (
        <div className="border-t border-[#C4C4C4] pt-5">
          <DecisionForm item={o} panel suggested={a.recommendation} />
        </div>
      )}
      <div className="flex flex-wrap gap-3 text-sm">
        <Link href={`/pipeline/${o.ref}`} className="text-[#3A2658] underline underline-offset-4">Open the full request</Link>
        {next && <Link href={`/triage?tab=${tab}&ref=${next}`} className="font-semibold text-[#3A2658] underline underline-offset-4">Next on the agenda →</Link>}
      </div>
    </section>
  );
}
