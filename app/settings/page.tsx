"use client";

// Route: /settings (proposed wireframe 13) - for the Digital Project Manager.
// People and roles, the reminder rule, stages, benefit categories and decision
// reasons. "Reset test data" puts the prototype back to the team's test data.

import { useState } from "react";
import { RolePage } from "@/components/store/app-frame";
import { ROLE_NAMES, useStore } from "@/components/store/store-provider";
import { OUTCOME_GROUPS, codeFor, labelFor } from "@/lib/settings";
import { RuleError, addReasonCode, setRemindDays, setRole } from "@/lib/store/actions";
import type { Outcome, Role } from "@/lib/store/types";

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F]";
const inputClass = `rounded-md border border-[#767676] bg-white px-3 py-2 text-sm text-[#141414] placeholder:text-[#5E5E5E] ${focusRing}`;
const sectionClass = "flex flex-col gap-3 border-t border-[#C4C4C4] pt-6";
const thClass = "py-2 pr-6 text-left text-sm font-semibold text-[#4A4A4A]";
const tdClass = "border-t border-[#C4C4C4] py-2 pr-6 text-sm";

export default function SettingsPage() {
  return (
    <RolePage roles={["dpm"]} active="/settings" message="Only the Digital Project Manager can see the settings.">
      {(me) => <Settings myId={me.person.id} />}
    </RolePage>
  );
}

function Settings({ myId }: { myId: string }) {
  const { data, run, reset } = useStore();
  const [label, setLabel] = useState("");
  const [outcome, setOutcome] = useState<Outcome>("declined");
  const [days, setDays] = useState(String(data.settings.remindDays));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function act(fn: Parameters<typeof run>[0], done: string) {
    try {
      run(fn);
      setMsg({ ok: true, text: done });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof RuleError ? err.message : "Not saved." });
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-[#4A4A4A]">Only the Digital Project Manager can change these.</p>
        <p aria-live="polite" className={`text-sm ${msg?.ok ? "text-[#1E6B30]" : "text-[#A30C05]"}`}>{msg?.text}</p>
      </header>

      <section aria-labelledby="people-heading" className={sectionClass}>
        <h2 id="people-heading" className="text-xl font-bold">People and roles</h2>
        <table className="w-full border-collapse">
          <caption className="sr-only">People and their roles</caption>
          <thead><tr><th scope="col" className={thClass}>Name</th><th scope="col" className={thClass}>Team</th><th scope="col" className={thClass}>Role</th></tr></thead>
          <tbody>
            {data.people.map((p) => (
              <tr key={p.id}>
                <td className={tdClass}>{p.full_name}</td>
                <td className={tdClass}>{p.department ?? "–"}</td>
                <td className={tdClass}>
                  <label htmlFor={`role-${p.id}`} className="sr-only">Role for {p.full_name}</label>
                  <select id={`role-${p.id}`} value={data.roles[p.id] ?? "requester"} disabled={p.id === myId}
                    onChange={(e) => act((d) => setRole(d, p.id, e.target.value as Role), `${p.full_name} is now ${ROLE_NAMES[e.target.value as Role]}.`)}
                    className={inputClass}>
                    {(Object.keys(ROLE_NAMES) as Role[]).map((r) => <option key={r} value={r}>{ROLE_NAMES[r]}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm text-[#4A4A4A]">You can&apos;t change your own role, so the pipeline always has a manager.</p>
      </section>

      <section aria-labelledby="reminders-heading" className={sectionClass}>
        <h2 id="reminders-heading" className="text-xl font-bold">Reminders</h2>
        <form className="flex flex-wrap items-center gap-3" onSubmit={(e) => { e.preventDefault(); act((d) => setRemindDays(d, Number(days)), "Reminder period saved."); }}>
          <label htmlFor="days" className="text-sm">Flag a request that has been in the same stage for more than</label>
          <input id="days" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} className={`w-20 ${inputClass}`} />
          <span className="text-sm">days</span>
          <button type="submit" className={`rounded-md border border-[#3A2658] px-4 py-2 text-sm text-[#3A2658] ${focusRing}`}>Save</button>
        </form>
        <p className="text-sm text-[#4A4A4A]">Used by the governance summary. The board&apos;s flag uses the team&apos;s agreed 14 days.</p>
      </section>

      <section aria-labelledby="stages-heading" className={sectionClass}>
        <h2 id="stages-heading" className="text-xl font-bold">Stages</h2>
        <table className="w-full border-collapse">
          <caption className="sr-only">Pipeline stages</caption>
          <thead><tr><th scope="col" className={thClass}>Stage</th><th scope="col" className={thClass}>What it means</th></tr></thead>
          <tbody>{data.stages.map((s) => <tr key={s.name}><td className={`${tdClass} font-semibold`}>{s.name}</td><td className={tdClass}>{s.description}</td></tr>)}</tbody>
        </table>
      </section>

      <section aria-labelledby="categories-heading" className={sectionClass}>
        <h2 id="categories-heading" className="text-xl font-bold">Benefit categories</h2>
        <ul className="flex flex-wrap gap-2">
          {data.benefitCategories.map((c) => <li key={c.name} className="rounded-full border border-[#8A8A8A] px-3 py-1 text-sm">{c.name} <span className="text-[#4A4A4A]">({c.unit === "words" ? "in words" : c.unit})</span></li>)}
        </ul>
      </section>

      <section aria-labelledby="reasons-heading" className={sectionClass}>
        <h2 id="reasons-heading" className="text-xl font-bold">Decision reasons</h2>
        <table className="w-full border-collapse">
          <caption className="sr-only">Decision reasons</caption>
          <thead><tr><th scope="col" className={thClass}>Decision</th><th scope="col" className={thClass}>Label people see</th><th scope="col" className={thClass}>Code</th></tr></thead>
          <tbody>
            {data.reasonCodes.map((r) => (
              <tr key={r.code}><td className={tdClass}>{OUTCOME_GROUPS[r.outcome] ?? r.outcome}</td><td className={tdClass}>{labelFor(r.code)}</td><td className={`${tdClass} font-mono text-xs`}>{r.code}</td></tr>
            ))}
          </tbody>
        </table>
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); act((d) => addReasonCode(d, codeFor(label), outcome), "Reason added. It is now offered when recording that decision."); setLabel(""); }}>
          <div className="flex flex-col gap-1">
            <label htmlFor="reason-outcome" className="text-sm">Decision</label>
            <select id="reason-outcome" value={outcome} onChange={(e) => setOutcome(e.target.value as Outcome)} className={inputClass}>
              {Object.entries(OUTCOME_GROUPS).map(([k, g]) => <option key={k} value={k}>{g}{g === "Closed" ? `: ${k.replace(/_/g, " ")}` : ""}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="reason-label" className="text-sm">Label people see</label>
            <input id="reason-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Benefit too small" className={`w-72 ${inputClass}`} />
          </div>
          <button type="submit" className={`rounded-md bg-[#B62E5F] px-5 py-2 text-sm font-semibold text-white ${focusRing}`}>+ Add a reason</button>
        </form>
      </section>

      <section aria-labelledby="reset-heading" className={sectionClass}>
        <h2 id="reset-heading" className="text-xl font-bold">Test data</h2>
        <p className="text-sm">All data is made up and saved in this browser only.</p>
        <button type="button" onClick={() => { if (window.confirm("Put everything back to the original test data? Your changes in this browser will be lost.")) { reset(); setMsg({ ok: true, text: "Test data reset." }); } }}
          className={`w-fit rounded-md border border-[#A30C05] px-4 py-2 text-sm text-[#A30C05] ${focusRing}`}>
          Reset test data
        </button>
      </section>
    </div>
  );
}
