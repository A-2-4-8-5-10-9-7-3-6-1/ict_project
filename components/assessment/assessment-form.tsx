"use client";

import { useState } from "react";
import { useStore } from "@/components/store/store-provider";
import { CRITERIA, OUTCOME_LABELS, weightedTotal, type Scores as UiScores } from "@/lib/assessment";
import { RuleError, addEstimatedBenefit, saveAssessment, sendToPanel, updateDataChecks } from "@/lib/store/actions";
import { assessmentFor } from "@/lib/store/views";
import type { Opportunity, Outcome, Scores } from "@/lib/store/types";

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F]";
const inputClass = `w-full rounded-md border border-[#767676] bg-white px-3 py-2 text-sm text-[#141414] placeholder:text-[#5E5E5E] ${focusRing}`;
const sectionClass = "flex flex-col gap-4 border-t border-[#C4C4C4] pt-6";
const saveButton = `w-fit rounded-md bg-[#3A2658] px-5 py-2 text-sm font-medium text-white hover:bg-[#2C1D44] ${focusRing}`;

function Message({ m }: { m: { ok: boolean; text: string } | null }) {
  return <p aria-live="polite" className={`text-sm ${m?.ok ? "text-[#1E6B30]" : "text-[#A30C05]"}`}>{m?.text}</p>;
}

export function DataChecks({ item }: { item: Opportunity }) {
  const { run } = useStore();
  const [personal, setPersonal] = useState(item.personal_data === null ? "unsure" : item.personal_data ? "yes" : "no");
  const [financial, setFinancial] = useState(!!item.financial_data);
  const [dpia, setDpia] = useState(item.dpia_status);
  const [restricted, setRestricted] = useState(item.is_restricted);
  const [m, setM] = useState<{ ok: boolean; text: string } | null>(null);

  function save(e: React.FormEvent) {
    e.preventDefault();
    run((d) => updateDataChecks(d, item.ref, {
      personal_data: personal === "unsure" ? null : personal === "yes",
      financial_data: financial,
      dpia_status: dpia,
      is_restricted: restricted,
    }));
    if (personal === "yes" && dpia === "Not needed") setDpia("Required");
    setM({ ok: true, text: personal === "yes" && dpia === "Not needed" ? "Saved. Personal data needs a DPIA, so it is now Required." : "Data checks saved." });
  }

  const warn = item.personal_data !== false || item.financial_data;
  return (
    <form onSubmit={save} className={`flex flex-col gap-3 rounded-md border p-5 ${warn ? "border-[#B8860B] bg-[#FCEFCB]" : "border-[#8A8A8A]"}`}>
      <h2 className="text-lg font-bold">Data checks</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="personal" className="text-sm font-semibold">Personal information about staff or students</label>
          <select id="personal" value={personal} onChange={(e) => setPersonal(e.target.value)} className={inputClass}>
            <option value="yes">Yes</option><option value="no">No</option><option value="unsure">Not sure yet</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="dpia" className="text-sm font-semibold">Data protection impact assessment (DPIA)</label>
          <select id="dpia" value={dpia} onChange={(e) => setDpia(e.target.value as Opportunity["dpia_status"])} className={inputClass}>
            {["Not needed", "Required", "In progress", "Done"].map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={financial} onChange={(e) => setFinancial(e.target.checked)} className="accent-[#3A2658]" /> Financial information</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={restricted} onChange={(e) => setRestricted(e.target.checked)} className="accent-[#3A2658]" /> Restricted: only the assigned engineer and the DPM can see it</label>
      <button type="submit" className={saveButton}>Save data checks</button>
      <Message m={m} />
    </form>
  );
}

export function AssessmentForm({ item }: { item: Opportunity }) {
  const { data, run, me } = useStore();
  const existing = assessmentFor(data, item.ref);
  const [scores, setScores] = useState<Scores>(
    existing?.scores ?? { strategic_alignment: null, benefit_potential: null, complexity: null, resource_requirements: null, speed_to_value: null },
  );
  const [notes, setNotes] = useState<Partial<Record<keyof Scores, string>>>(existing?.notes ?? {});
  const [feasibility, setFeasibility] = useState(existing?.feasibility ?? "");
  const [fastTrack, setFastTrack] = useState(existing?.fast_track ?? false);
  const [recOutcome, setRecOutcome] = useState<Outcome>(existing?.recommendation?.outcome ?? "accepted");
  const [recText, setRecText] = useState(existing?.recommendation?.reason_text ?? "");
  const [m, setM] = useState<{ ok: boolean; text: string } | null>(null);
  const total = weightedTotal(scores as UiScores);

  function save(e: React.FormEvent) {
    e.preventDefault();
    run((d) => saveAssessment(d, me?.person.id ?? "", {
      ref: item.ref, scores, notes, feasibility, fast_track: fastTrack,
      recommendation: recText.trim() ? { outcome: recOutcome, reason_text: recText.trim() } : null,
    }, new Date()));
    setM({ ok: true, text: "Assessment saved." });
  }

  function toPanel() {
    try {
      run((d) => sendToPanel(d, item.ref));
      setM({ ok: true, text: "Sent to the triage panel. It is on the agenda for the next meeting." });
    } catch (err) {
      setM({ ok: false, text: err instanceof RuleError ? err.message : "Not sent." });
    }
  }

  return (
    <form onSubmit={save} className={sectionClass}>
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold">Assessment: the 5 PID criteria</h2>
        <span className="text-sm text-[#4A4A4A]">5 is good for every criterion</span>
      </div>
      {CRITERIA.map((c) => {
        const key = c.column as keyof Scores;
        return (
          <div key={c.column} className="grid items-center gap-3 md:grid-cols-[220px_90px_1fr]">
            <label htmlFor={`score-${c.column}`} className="font-semibold">
              {c.label}
              <span className="block text-xs font-normal text-[#4A4A4A]">{Math.round(c.weight * 100)}% · {c.hint}</span>
            </label>
            <select id={`score-${c.column}`} value={scores[key] ?? ""} onChange={(e) => setScores((s) => ({ ...s, [key]: e.target.value ? Number(e.target.value) : null }))} className={inputClass}>
              <option value="">–</option>
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <input aria-label={`${c.label} note`} value={notes[key] ?? ""} onChange={(e) => setNotes((x) => ({ ...x, [key]: e.target.value }))} placeholder="Why this score (optional)" className={inputClass} />
          </div>
        );
      })}
      <p className="rounded-md bg-[#F4F4F4] p-4">
        <strong>Weighted score: {total === null ? "score all five" : `${total.toFixed(1)} out of 5`}</strong>
        <span className="ml-2 text-sm text-[#4A4A4A]">The score helps you decide and explain. People make the decision.</span>
      </p>
      <div className="flex flex-col gap-1">
        <label htmlFor="feasibility" className="font-semibold">Feasibility advice from the engineer</label>
        <textarea id="feasibility" value={feasibility} onChange={(e) => setFeasibility(e.target.value)} placeholder="Is the data there? Which systems? Is there a simpler answer?" className={`${inputClass} min-h-20`} />
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={fastTrack} onChange={(e) => setFastTrack(e.target.checked)} className="accent-[#3A2658]" /> Fast track: small, low risk, no personal data</label>
      <div className="grid gap-3 md:grid-cols-[220px_1fr]">
        <div className="flex flex-col gap-1">
          <label htmlFor="rec-outcome" className="font-semibold">Your recommendation</label>
          <select id="rec-outcome" value={recOutcome} onChange={(e) => setRecOutcome(e.target.value as Outcome)} className={inputClass}>
            {Object.entries(OUTCOME_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="rec-text" className="font-semibold">Why (for the panel)</label>
          <input id="rec-text" value={recText} onChange={(e) => setRecText(e.target.value)} placeholder="e.g. Saves about 300 hours each Clearing" className={inputClass} />
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className={saveButton}>Save assessment</button>
        <button type="button" onClick={toPanel} disabled={existing?.sent_to_panel} className={`rounded-md border border-[#3A2658] bg-white px-5 py-2 text-sm font-medium text-[#3A2658] hover:bg-[#EFEBF5] disabled:opacity-50 ${focusRing}`}>
          {existing?.sent_to_panel ? "On the triage panel's agenda" : "Send to the triage panel"}
        </button>
      </div>
      <Message m={m} />
    </form>
  );
}

export function EstimatedBenefits({ item }: { item: Opportunity }) {
  const { data, run } = useStore();
  const lines = data.benefits.filter((b) => b.ref === item.ref);
  const [category, setCategory] = useState("Efficiency");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("");
  const [m, setM] = useState<{ ok: boolean; text: string } | null>(null);
  const unit = data.benefitCategories.find((c) => c.name === category)?.unit ?? "words";

  function add(e: React.FormEvent) {
    e.preventDefault();
    try {
      const n = amount.trim() ? Number(amount.replace(/[£,\s]/g, "")) : null;
      if (unit !== "words" && (n === null || !Number.isFinite(n) || n < 0)) throw new RuleError(`Enter the estimated ${unit === "hours" ? "hours a year" : "pounds a year"} as a number.`);
      if (!description.trim()) throw new RuleError("Describe the benefit in a few words.");
      run((d) => addEstimatedBenefit(d, item.ref, {
        category, description: description.trim(), method: method.trim() || "Estimated at assessment",
        est_hours_per_year: unit === "hours" ? n : null, est_gbp_per_year: unit === "pounds" ? n : null,
        rating: unit === "words" ? ((amount as "Low" | "Medium" | "High") || null) : null,
      }));
      setDescription(""); setAmount(""); setMethod("");
      setM({ ok: true, text: "Benefit added. The actual figure is checked after go-live." });
    } catch (err) {
      setM({ ok: false, text: err instanceof RuleError ? err.message : "Not added." });
    }
  }

  return (
    <section aria-labelledby="benefits-heading" className={sectionClass}>
      <div className="flex items-baseline justify-between">
        <h2 id="benefits-heading" className="text-lg font-bold">Estimated benefit</h2>
        <span className="text-sm text-[#4A4A4A]">Recorded now. Actual is checked after go-live.</span>
      </div>
      {lines.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {lines.map((b) => (
            <li key={b.id} className="flex gap-4 rounded-md border border-[#8A8A8A] p-3 text-sm">
              <span className="w-32 shrink-0 font-semibold">{b.category}</span>
              <span>
                {b.est_hours_per_year !== null ? `${b.est_hours_per_year} staff hours a year · ` : ""}
                {b.est_gbp_per_year !== null ? `£${b.est_gbp_per_year.toLocaleString("en-GB")} a year · ` : ""}
                {b.description}{b.rating ? ` (${b.rating})` : ""}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[#4A4A4A]">No benefit estimated yet.</p>
      )}
      <form onSubmit={add} className="grid gap-3 md:grid-cols-[160px_1fr_160px]">
        <div className="flex flex-col gap-1">
          <label htmlFor="b-cat" className="text-sm font-semibold">Category</label>
          <select id="b-cat" value={category} onChange={(e) => { setCategory(e.target.value); setAmount(""); }} className={inputClass}>
            {data.benefitCategories.map((c) => <option key={c.name}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="b-desc" className="text-sm font-semibold">What changes</label>
          <input id="b-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Fewer leaver forms typed by hand" className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="b-amount" className="text-sm font-semibold">{unit === "hours" ? "Hours a year" : unit === "pounds" ? "£ a year" : "Rating"}</label>
          {unit === "words" ? (
            <select id="b-amount" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass}>
              <option value="">None</option><option>Low</option><option>Medium</option><option>High</option>
            </select>
          ) : (
            <input id="b-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />
          )}
        </div>
        <div className="flex flex-col gap-1 md:col-span-3">
          <label htmlFor="b-method" className="text-sm font-semibold">How it was worked out</label>
          <input id="b-method" value={method} onChange={(e) => setMethod(e.target.value)} placeholder="e.g. (2 h − 0.5 h) × 12 times a year × 4 people = 72 h" className={inputClass} />
        </div>
        <button type="submit" className={saveButton}>+ Add benefit</button>
      </form>
      <Message m={m} />
    </section>
  );
}
