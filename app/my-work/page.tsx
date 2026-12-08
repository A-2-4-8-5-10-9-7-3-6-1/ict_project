"use client";

// Route: /my-work (proposed wireframe 11) - an AI Foundry engineer's own work.
// Engineers see what is assigned to them, what still blocks the go-live check,
// and post progress notes and the Jira delivery key.

import { useState } from "react";
import Link from "next/link";
import { RolePage } from "@/components/store/app-frame";
import { useStore } from "@/components/store/store-provider";
import { RuleError, engineerUpdate } from "@/lib/store/actions";
import { daysSince, goLiveChecks } from "@/lib/delivery";
import { toDeliveryItem } from "@/lib/store/delivery-view";
import type { Opportunity } from "@/lib/store/types";

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F]";
const fieldClass = `w-full rounded-md border border-[#767676] bg-white px-3 py-2 text-sm text-[#141414] placeholder:text-[#5E5E5E] ${focusRing}`;
const tagClass = "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium";
const ORDER = ["In progress", "Review", "Paused", "Live", "Deferred", "Closed"];

export default function MyWorkPage() {
  const { data } = useStore();
  return (
    <RolePage roles={["engineer"]} active="/my-work" message="This page is for AI Foundry engineers.">
      {(me) => {
        const items = data.opportunities
          .filter((o) => o.engineer_id === me.person.id)
          .sort((a, b) => ORDER.indexOf(a.stage) - ORDER.indexOf(b.stage) || a.status_since.localeCompare(b.status_since));
        return (
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
            <header>
              <h1 className="text-3xl font-bold">My work</h1>
              <p className="mt-1 text-sm text-[#5E5E5E]">Requests assigned to you. Add a progress note so the Digital Project Manager can see where each one is.</p>
            </header>
            {items.length === 0 ? (
              <p className="text-sm text-[#5E5E5E]">Nothing is assigned to you at the moment.</p>
            ) : (
              <ul className="flex flex-col gap-4">{items.map((o) => <WorkCard key={o.ref} o={o} personId={me.person.id} />)}</ul>
            )}
          </div>
        );
      }}
    </RolePage>
  );
}

function WorkCard({ o, personId }: { o: Opportunity; personId: string }) {
  const { data, run } = useStore();
  const item = toDeliveryItem(data, o);
  const days = daysSince(o.status_since, Date.now());
  const gaps = goLiveChecks(item).filter((c) => !c.done);
  const [note, setNote] = useState(o.status_detail ?? "");
  const [jira, setJira] = useState(o.jira_key ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      run((d) => engineerUpdate(d, personId, o.ref, note, jira));
      setMsg({ ok: true, text: "Saved." });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof RuleError ? err.message : "Not saved." });
    }
  }

  return (
    <li>
      <article aria-labelledby={`work-${o.ref}`} className="flex flex-col gap-3 rounded-lg border border-[#8A8A8A] p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs text-[#5E5E5E]">{o.ref}{o.jira_key ? ` · Jira ${o.jira_key}` : ""} · {o.department}</p>
            <h2 id={`work-${o.ref}`} className="text-lg font-semibold"><Link href={`/pipeline/${o.ref}/delivery`} className="hover:underline">{o.title}</Link></h2>
          </div>
          <span className={`${tagClass} border-[#3A2658] bg-[#EFEBF5] text-[#3A2658]`}>{o.stage} · {days} {days === 1 ? "day" : "days"}</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {o.is_restricted && <span className={`${tagClass} border-[#842C7E] bg-[#F5E9F4] text-[#842C7E]`}>Restricted</span>}
          {o.personal_data !== false && <span className={`${tagClass} border-[#B8860B] bg-[#FCEFCB]`}>{o.personal_data === null ? "Personal data: not sure" : "Personal data"}</span>}
          {o.financial_data && <span className={`${tagClass} border-[#B8860B] bg-[#FCEFCB]`}>Financial data</span>}
        </div>
        {o.stage === "In progress" && (
          <div className="rounded-md bg-[#F4F4F4] p-3 text-sm">
            <p className="font-medium">Before the go-live check</p>
            {gaps.length === 0 ? <p className="text-[#1E6B30]">Ready: every check is done.</p> : (
              <ul className="list-disc pl-5">{gaps.map((g) => <li key={g.label}>{g.detail}</li>)}</ul>
            )}
          </div>
        )}
        <form onSubmit={save} className="flex flex-col gap-2">
          <label htmlFor={`note-${o.ref}`} className="text-sm font-medium">Progress note</label>
          <textarea id={`note-${o.ref}`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: flow built, waiting for the business owner to test" className={`${fieldClass} min-h-20`} />
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor={`jira-${o.ref}`} className="text-sm font-medium">Jira delivery item</label>
              <input id={`jira-${o.ref}`} value={jira} onChange={(e) => setJira(e.target.value)} placeholder="e.g. LAF-101" className={`w-40 ${fieldClass}`} />
            </div>
            <button type="submit" className={`rounded-md bg-[#3A2658] px-5 py-2 text-sm font-medium text-white hover:bg-[#2C1D44] ${focusRing}`}>Save update</button>
            <p aria-live="polite" className={`text-sm ${msg?.ok ? "text-[#1E6B30]" : "text-[#A30C05]"}`}>{msg?.text}</p>
          </div>
        </form>
      </article>
    </li>
  );
}
