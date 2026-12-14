"use client";

import { useState } from "react";
import { useStore } from "@/components/store/store-provider";
import { RuleError, addSeveralIdeas } from "@/lib/store/actions";
import { EMPTY_ROW, isBlank, parsePasted, rowErrors, type IdeaRow } from "@/lib/bulk-ideas";

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F]";
const inputClass = `w-full rounded-md border border-[#767676] bg-white px-3 py-2 text-sm text-[#141414] placeholder:text-[#5E5E5E] ${focusRing}`;

export function BulkForm({ teams, people }: { teams: string[]; people: { id: string; full_name: string }[] }) {
  const { run } = useStore();
  const [event, setEvent] = useState("");
  const [date, setDate] = useState("");
  const [rows, setRows] = useState<IdeaRow[]>([EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState("");
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const filled = rows.filter((r) => !isBlank(r)).length;
  const setRow = (i: number, change: Partial<IdeaRow>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...change } : r)));

  function applyPasted() {
    const parsed = parsePasted(pasted, teams, people);
    if (parsed.length) setRows(parsed);
    setPasting(false);
    setPasted("");
    setMessage({ ok: true, text: `${parsed.length} ${parsed.length === 1 ? "idea" : "ideas"} filled in from your list. Check the team and contact for each.` });
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    const found = rowErrors(rows);
    setErrors(found);
    if (Object.keys(found).length) return;
    if (filled === 0) {
      setMessage({ ok: false, text: "Add at least one idea." });
      return;
    }
    try {
      const { refs } = run((d) => addSeveralIdeas(d, rows, event, date, new Date()));
      setMessage({ ok: true, text: `Added ${refs.length} ideas to Review: ${refs.join(", ")}.` });
      setRows([EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    } catch (err) {
      setMessage({ ok: false, text: err instanceof RuleError ? err.message : "Nothing was added." });
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="event" className="text-sm font-semibold">Event</label>
          <input id="event" value={event} onChange={(e) => setEvent(e.target.value)} placeholder="e.g. Estates hackathon" className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="event-date" className="text-sm font-semibold">Date</label>
          <input id="event-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
        </div>
      </div>

      {Object.keys(errors).length > 0 && (
        <ul role="alert" className="list-disc rounded-md border-2 border-[#DA1007] bg-[#FDE7E6] py-3 pl-8 pr-4 text-sm">
          {Object.values(errors).map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}

      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">Ideas to add</caption>
        <thead>
          <tr className="text-left">
            <th scope="col" className="pb-2 pr-3 font-semibold">Idea title</th>
            <th scope="col" className="pb-2 pr-3 font-semibold">Problem it solves</th>
            <th scope="col" className="pb-2 pr-3 font-semibold">Team</th>
            <th scope="col" className="pb-2 font-semibold">Contact</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const n = i + 1;
            const bad = !!errors[n];
            return (
              <tr key={i} className="align-top">
                <td className="pb-3 pr-3">
                  <input aria-label={`Idea ${n} title`} value={row.title} onChange={(e) => setRow(i, { title: e.target.value })}
                    placeholder="Title" aria-invalid={bad && !row.title.trim()} className={inputClass} />
                </td>
                <td className="pb-3 pr-3">
                  <input aria-label={`Idea ${n} problem it solves`} value={row.problem} onChange={(e) => setRow(i, { problem: e.target.value })}
                    placeholder="One or two sentences" className={inputClass} />
                </td>
                <td className="pb-3 pr-3">
                  <select aria-label={`Idea ${n} team`} value={row.department} onChange={(e) => setRow(i, { department: e.target.value })}
                    aria-invalid={bad && !row.department} className={inputClass}>
                    <option value="">Team</option>
                    {teams.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </td>
                <td className="pb-3">
                  <select aria-label={`Idea ${n} contact`} value={row.contactId} onChange={(e) => setRow(i, { contactId: e.target.value })}
                    aria-invalid={bad && !row.contactId} className={inputClass}>
                    <option value="">Name</option>
                    {people.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                  </select>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button type="button" onClick={() => setRows((rs) => [...rs, EMPTY_ROW])} className={`w-fit text-sm font-semibold text-[#3A2658] underline underline-offset-4 ${focusRing}`}>
        + Add another idea
      </button>

      <div className="flex flex-col gap-3 rounded-md bg-[#F4F4F4] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">Or paste a list: one idea per line, or a table copied from a spreadsheet (title, problem, team, contact).</p>
          <button type="button" onClick={() => setPasting((p) => !p)} aria-expanded={pasting} className={`rounded-md border border-[#767676] bg-white px-4 py-2 text-sm ${focusRing}`}>
            Paste a list
          </button>
        </div>
        {pasting && (
          <div className="flex flex-col gap-2">
            <label htmlFor="paste" className="text-sm font-semibold">Your list</label>
            <textarea id="paste" value={pasted} onChange={(e) => setPasted(e.target.value)} className={`${inputClass} min-h-28`} />
            <button type="button" onClick={applyPasted} disabled={!pasted.trim()} className={`w-fit rounded-md bg-[#3A2658] px-4 py-2 text-sm text-white disabled:opacity-50 ${focusRing}`}>
              Fill in the rows
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className={`rounded-md bg-[#B62E5F] px-5 py-3 text-base font-semibold text-white hover:bg-[#9A2650] disabled:opacity-50 ${focusRing}`}>
          {`Add ${filled} ${filled === 1 ? "idea" : "ideas"} to Review`}
        </button>
        <p className="text-sm text-[#4A4A4A]">Each gets its own reference, and the contact can follow it in My requests.</p>
      </div>
      <p aria-live="polite" className={`text-sm ${message?.ok ? "text-[#1E6B30]" : "text-[#A30C05]"}`}>{message?.text}</p>
    </form>
  );
}
