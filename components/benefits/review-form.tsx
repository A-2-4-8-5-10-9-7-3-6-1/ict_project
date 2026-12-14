"use client";

import { useState } from "react";
import { useStore } from "@/components/store/store-provider";
import { RuleError, saveBenefitReview } from "@/lib/store/actions";
import { OUTCOMES, estimateText, parseActual, unitOf, type LiveSolution } from "@/lib/benefits";

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F]";
const inputClass = `w-full rounded-md border border-[#767676] bg-white px-3 py-2 text-sm text-[#141414] placeholder:text-[#5E5E5E] ${focusRing}`;
const pillClass = "inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#767676] bg-white px-4 py-2 text-sm has-[:checked]:border-2 has-[:checked]:border-[#3A2658] has-[:checked]:bg-[#EFEBF5] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#B62E5F]";

export function ReviewForm({ solution }: { solution: LiveSolution }) {
  const { run } = useStore();
  const [actuals, setActuals] = useState<Record<number, string>>(() =>
    Object.fromEntries(
      solution.benefits.map((b) => [
        b.id,
        unitOf(b.category) === "hours"
          ? b.actual_hours_per_year?.toString() ?? ""
          : unitOf(b.category) === "pounds"
            ? b.actual_gbp_per_year?.toString() ?? ""
            : "",
      ]),
    ),
  );
  const [outcome, setOutcome] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function save(e: React.FormEvent) {
    e.preventDefault();
    const found: Record<number, string> = {};
    const changes: { id: number; actual_hours_per_year?: number | null; actual_gbp_per_year?: number | null; note?: string }[] = [];
    for (const b of solution.benefits) {
      const text = actuals[b.id] ?? "";
      const unit = unitOf(b.category);
      if (unit === "words") {
        if (text.trim()) changes.push({ id: b.id, note: text.trim() });
        continue;
      }
      const { value, error } = parseActual(text);
      if (error) found[b.id] = error;
      else if (value !== null) changes.push({ id: b.id, [unit === "hours" ? "actual_hours_per_year" : "actual_gbp_per_year"]: value });
    }
    setErrors(found);
    if (Object.keys(found).length) return;
    if (!outcome) {
      setMessage({ ok: false, text: "Choose an outcome: Met, Partly met or Not met." });
      return;
    }
    try {
      run((d) => saveBenefitReview(d, solution.ref, changes, outcome, notes, new Date()));
      setMessage({ ok: true, text: "Review saved. The actual figures now count in the rolling benefits total." });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof RuleError ? err.message : "Not saved." });
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-6">
      {solution.benefits.length === 0 ? (
        <p className="rounded-md bg-[#F4F4F4] p-4 text-sm">No benefits were estimated for this solution at triage.</p>
      ) : (
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Estimated and actual benefits</caption>
          <thead>
            <tr className="border-b border-[#8A8A8A] text-left">
              <th scope="col" className="py-2 pr-4 font-semibold">Benefit</th>
              <th scope="col" className="py-2 pr-4 font-semibold">Estimated at triage</th>
              <th scope="col" className="py-2 font-semibold">Actual</th>
            </tr>
          </thead>
          <tbody>
            {solution.benefits.map((b) => {
              const unit = unitOf(b.category);
              const id = `actual-${b.id}`;
              return (
                <tr key={b.id} className="border-b border-[#C4C4C4] align-top">
                  <th scope="row" className="py-3 pr-4 text-left font-semibold">{b.category}</th>
                  <td className="py-3 pr-4">{estimateText(b)}</td>
                  <td className="py-3">
                    <label htmlFor={id} className="sr-only">Actual {b.category}</label>
                    <input
                      id={id}
                      value={actuals[b.id] ?? ""}
                      onChange={(e) => setActuals((a) => ({ ...a, [b.id]: e.target.value }))}
                      inputMode={unit === "words" ? "text" : "decimal"}
                      placeholder={unit === "hours" ? "Hours a year" : unit === "pounds" ? "£ a year" : "Describe what changed"}
                      aria-invalid={!!errors[b.id]}
                      aria-describedby={errors[b.id] ? `${id}-error` : undefined}
                      className={`${inputClass} ${errors[b.id] ? "border-2 border-[#DA1007]" : ""}`}
                    />
                    {errors[b.id] && <p id={`${id}-error`} className="mt-1 text-sm text-[#A30C05]">{errors[b.id]}</p>}
                    {b.actual_checked_on && <p className="mt-1 text-xs text-[#5E5E5E]">Last checked {b.actual_checked_on}</p>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-semibold">Outcome</legend>
        <div className="flex flex-wrap gap-3">
          {OUTCOMES.map((o) => (
            <label key={o} className={pillClass}>
              <input type="radio" name="outcome" value={o} checked={outcome === o} onChange={() => setOutcome(o)} className="accent-[#3A2658]" />
              {o}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor="owner-notes" className="font-semibold">What the business owner said</label>
        <textarea id="owner-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes from the review" className={`${inputClass} min-h-24`} />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className={`rounded-md bg-[#B62E5F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#9A2650] disabled:opacity-50 ${focusRing}`}>
          Save review
        </button>
        <p className="text-sm text-[#4A4A4A]">Adds the actual figure to the rolling benefits total.</p>
      </div>
      <p aria-live="polite" className={`text-sm ${message?.ok ? "text-[#1E6B30]" : "text-[#A30C05]"}`}>{message?.text}</p>
    </form>
  );
}
