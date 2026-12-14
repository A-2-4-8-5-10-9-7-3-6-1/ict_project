"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { RolePage } from "@/components/store/app-frame";
import { useStore } from "@/components/store/store-provider";
import { DeliveryActions } from "@/components/delivery/delivery-actions";
import { DELIVERY_STEPS, REMIND_DAYS, daysSince, deliveryStep, formatDate, goLiveChecks } from "@/lib/delivery";
import { toDeliveryItem } from "@/lib/store/delivery-view";
import { visibleToTeam } from "@/lib/store/views";

export default function DeliveryPage() {
  return (
    <Suspense fallback={null}>
      <DeliveryPageInner />
    </Suspense>
  );
}

function DeliveryPageInner() {
  const { data } = useStore();
  const params = useParams<{ ref: string }>();
  const ref = decodeURIComponent(params.ref).toUpperCase();
  return (
    <RolePage roles={["dpm", "triage", "engineer"]} active="/pipeline" message="This page is for the AI Foundry team.">
      {(me) => {
        const o = visibleToTeam(data, me.role, me.person.id).find((x) => x.ref === ref);
        if (!o) return <p role="status">We couldn&apos;t find that request, or you don&apos;t have access to it.</p>;
        const item = toDeliveryItem(data, o);
      const now = Date.now();
      const days = daysSince(item.status_since, now);
      const step = deliveryStep(item);
      const checks = goLiveChecks(item);
      const approved = [...item.decisions].reverse().find((d) => d.outcome === "accepted");
    
      return (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
            <Link href="/pipeline" className="text-sm text-[#3A2658] underline underline-offset-4">← Back to the pipeline</Link>
            <header className="flex flex-col gap-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#4A4A4A]">{item.stage} · Ref {item.ref}</p>
              <h1 className="text-3xl font-bold">{item.title}</h1>
            </header>
    
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-[#5E5E5E]">Business owner</dt><dd>{item.business_owner ?? "Not confirmed"}</dd></div>
              <div><dt className="text-[#5E5E5E]">Engineer</dt><dd>{item.engineer ?? "Not assigned"}</dd></div>
              <div><dt className="text-[#5E5E5E]">Approved</dt><dd>{approved ? `${formatDate(approved.decided_at)}${approved.decided_by ? ` by ${approved.decided_by}` : ""}` : "–"}</dd></div>
              <div><dt className="text-[#5E5E5E]">Jira</dt><dd>{item.jira_key ?? "Not linked yet"}</dd></div>
            </dl>
    
            {item.stage === "In progress" && days > REMIND_DAYS && (
              <div role="status" className="rounded-md border-2 border-[#DA1007] bg-[#FDE7E6] p-4 text-sm">
                <p className="font-semibold text-[#A30C05]">Over {REMIND_DAYS} days in this stage</p>
                <p>Check where it is with the engineer, add a progress update, or pause or stop the work.</p>
              </div>
            )}
            {item.stage === "In progress" && !checks[0].done && (
              <div role="status" className="rounded-md border-2 border-[#DA1007] bg-[#FDE7E6] p-4 text-sm">
                <p className="font-semibold text-[#A30C05]">Go-live is blocked</p>
                <p>No business owner has been confirmed. Someone in {item.department} must agree to own it before it goes live.</p>
              </div>
            )}
    
            <section aria-labelledby="progress-heading" className="flex flex-col gap-3">
              <h2 id="progress-heading" className="text-lg font-bold">Progress</h2>
              <ol className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                {DELIVERY_STEPS.map((label, i) => (
                  <li key={label} className={i <= step ? "font-semibold text-[#141414]" : "text-[#5E5E5E]"}>
                    <span aria-hidden="true">{i < step ? "✓ " : i === step ? "● " : "○ "}</span>
                    {label}
                    <span className="sr-only">{i < step ? " (done)" : i === step ? " (current step)" : " (not yet)"}</span>
                  </li>
                ))}
              </ol>
              {item.status_detail && <p className="text-sm">Latest: {item.status_detail} <span className="text-[#5E5E5E]">({days} {days === 1 ? "day" : "days"} in {item.stage})</span></p>}
            </section>
    
            <section aria-labelledby="check-heading" className="flex flex-col gap-3 border-t border-[#C4C4C4] pt-6">
              <div className="flex items-baseline justify-between">
                <h2 id="check-heading" className="text-lg font-bold">Go-live check</h2>
                <span className="text-sm text-[#4A4A4A]">All must be done</span>
              </div>
              <ul className="flex flex-col gap-2">
                {checks.map((c) => (
                  <li key={c.label} className="flex gap-3 text-sm">
                    <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-xs ${c.done ? "border-[#3A2658] bg-[#3A2658] text-white" : "border-[#DA1007] text-[#A30C05]"}`}>
                      {c.done ? "✓" : "!"}
                    </span>
                    <span>
                      <span className={`font-semibold ${c.done ? "" : "text-[#A30C05]"}`}>{c.label}</span>
                      <span className="sr-only">{c.done ? ": done" : ": not done"}</span>
                      <span className="block text-[#4A4A4A]">{c.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
    
            {me.role === "dpm" ? (
              <DeliveryActions item={item} />
            ) : (
              <p className="text-sm text-[#4A4A4A]">Only the Digital Project Manager can change the owner, record testing or mark it Live. Add progress notes in My work.</p>
            )}
            {item.stage === "Live" && (
          <p role="status" className="rounded-md border border-[#3A2658] bg-[#EFEBF5] p-4 text-sm font-semibold">Live since {formatDate(item.status_since)}. The requester sees this in My requests.</p>
        )}
        {item.stage === "Live" && (
              <Link href={`/benefits?ref=${item.ref}`} className="text-sm text-[#3A2658] underline underline-offset-4">Check its benefits</Link>
            )}
    
            <section aria-labelledby="history-heading" className="flex flex-col gap-2 border-t border-[#C4C4C4] pt-6">
              <h2 id="history-heading" className="text-lg font-bold">History</h2>
              <ul className="flex flex-col gap-1 text-sm">
                {item.decisions.map((d, i) => (
                  <li key={i}>{formatDate(d.decided_at)}: {d.outcome.replace(/_/g, " ")}{d.decided_by ? ` by ${d.decided_by}` : ""} - {d.reason_text}</li>
                ))}
                <li>{formatDate(item.status_since)}: moved to {item.stage}</li>
              </ul>
              <Link href={`/pipeline/${item.ref}`} className="text-sm text-[#3A2658] underline underline-offset-4">Open the full request</Link>
            </section>
          </div>
        );
      }}
    </RolePage>
  );
}
