"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/store/store-provider";
import { RuleError, submitIdea } from "@/lib/store/actions";
import {
  DATA_ANSWERS,
  EMPTY_ANSWERS,
  HOW_OFTEN,
  PEOPLE_INVOLVED,
  checkAnswers,
  type FieldErrors,
  type IntakeAnswers,
} from "@/lib/requests";
import {
  errorTextClass,
  hintClass,
  inputClass,
  inputErrorClass,
  labelClass,
  pillClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "./styles";

const DRAFT_KEY = "ai-foundry-draft-idea";

const FIELD_IDS: [keyof IntakeAnswers, string][] = [
  ["problem", "q-problem"],
  ["department", "q-team"],
  ["howOften", "q-often-0"],
  ["peopleInvolved", "q-people-0"],
  ["timeEachTime", "q-time"],
  ["tools", "q-tools"],
  ["data", "q-data-0"],
];

export function SubmitForm({
  teams,
  people,
  myTeam,
  askingAs,
}: {
  teams: string[];
  people: { id: string; full_name: string; department: string | null }[];
  myTeam: string | null;
  askingAs: string;
}) {
  const router = useRouter();
  const { run, me } = useStore();
  const [answers, setAnswers] = useState<IntakeAnswers>({ ...EMPTY_ANSWERS, department: myTeam && teams.includes(myTeam) ? myTeam : "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const draft = window.localStorage.getItem(DRAFT_KEY);
      if (draft) {
        setAnswers((a) => ({ ...a, ...JSON.parse(draft) }));
        setMessage("We've filled in the draft you saved earlier.");
      }
    } catch {
      // Storage can be blocked; the form still works without it
    }
  }, []);

  const set = (change: Partial<IntakeAnswers>) => setAnswers((a) => ({ ...a, ...change }));
  const errorList = FIELD_IDS.filter(([key]) => errors[key]);

  function saveDraft() {
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(answers));
      setMessage("Saved in this browser. Come back to Submit an idea to finish it.");
    } catch {
      setMessage("Could not save a draft in this browser.");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const found = checkAnswers(answers);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setTimeout(() => summaryRef.current?.focus(), 0);
      return;
    }
    if (!me) return;
    setSaving(true);
    setMessage(null);
    let ref: string;
    try {
      ref = run((d) => submitIdea(d, me.person.id, answers, new Date())).ref;
    } catch (err) {
      setSaving(false);
      setMessage(err instanceof RuleError ? err.message : "Something went wrong and your idea was not sent. Please try again.");
      return;
    }
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {}
    router.push(`/submit/${ref}`);
  }

  const err = (key: keyof IntakeAnswers, id: string) =>
    errors[key] ? (
      <p id={`${id}-error`} className={errorTextClass}>
        {errors[key]}
      </p>
    ) : null;
  const describedBy = (key: keyof IntakeAnswers, id: string, hint?: string) =>
    [hint, errors[key] ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-8">
      {errorList.length > 0 && (
        <div ref={summaryRef} tabIndex={-1} role="alert" className="rounded-md border-2 border-[#DA1007] bg-[#FDE7E6] p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F]">
          <h2 className="font-semibold">Please fix {errorList.length === 1 ? "this answer" : `these ${errorList.length} answers`}</h2>
          <ul className="mt-2 list-disc pl-5">
            {errorList.map(([key, id]) => (
              <li key={key}>
                <a href={`#${id}`} className="text-[#A30C05] underline underline-offset-4">{errors[key]}</a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="flex items-center gap-3 rounded-md bg-[#F4F4F4] px-4 py-3 text-sm">
        <span aria-hidden="true" className="h-6 w-6 rounded-full border border-[#8A8A8A]" />
        Asking as {askingAs}. Filled in from your University account.
      </p>

      <div className="flex flex-col gap-2">
        <label htmlFor="q-problem" className={labelClass}>1. What&apos;s the problem, and who has it? *</label>
        <p id="q-problem-hint" className={hintClass}>Describe what happens today and what goes wrong.</p>
        <textarea
          id="q-problem"
          value={answers.problem}
          onChange={(e) => set({ problem: e.target.value })}
          aria-invalid={!!errors.problem}
          aria-describedby={describedBy("problem", "q-problem", "q-problem-hint")}
          placeholder="e.g. Line managers type the same details into several leaver forms, and we chase the missing ones by email."
          className={`${inputClass} min-h-32 ${errors.problem ? inputErrorClass : ""}`}
        />
        {err("problem", "q-problem")}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="q-team" className={labelClass}>2. Which team or department does it affect? *</label>
        <select
          id="q-team"
          value={answers.department}
          onChange={(e) => set({ department: e.target.value })}
          aria-invalid={!!errors.department}
          aria-describedby={describedBy("department", "q-team")}
          className={`max-w-sm ${inputClass} ${errors.department ? inputErrorClass : ""}`}
        >
          <option value="">Choose a team</option>
          {teams.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        {err("department", "q-team")}
      </div>

      <Choice legend="3. How often does the task happen? *" name="q-often" options={HOW_OFTEN} value={answers.howOften}
        onChange={(v) => set({ howOften: v })} error={errors.howOften} />
      <Choice legend="4. How many people are involved? *" name="q-people" options={PEOPLE_INVOLVED} value={answers.peopleInvolved}
        onChange={(v) => set({ peopleInvolved: v })} error={errors.peopleInvolved} />

      <div className="flex flex-col gap-2">
        <label htmlFor="q-time" className={labelClass}>5. Roughly how long does it take each time, today? *</label>
        <div className="flex flex-wrap items-center gap-3">
          <input
            id="q-time"
            value={answers.timeEachTime}
            disabled={answers.timeNotSure}
            onChange={(e) => set({ timeEachTime: e.target.value })}
            aria-invalid={!!errors.timeEachTime}
            aria-describedby={describedBy("timeEachTime", "q-time")}
            placeholder="e.g. 2 hours"
            className={`max-w-sm ${inputClass} disabled:bg-[#F4F4F4] ${errors.timeEachTime ? inputErrorClass : ""}`}
          />
          <label className={pillClass}>
            <input type="checkbox" checked={answers.timeNotSure} onChange={(e) => set({ timeNotSure: e.target.checked })} className="accent-[#3A2658]" />
            Not sure
          </label>
        </div>
        {err("timeEachTime", "q-time")}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="q-tools" className={labelClass}>6. Which tools, spreadsheets or systems do you use for it? *</label>
        <input
          id="q-tools"
          value={answers.tools}
          onChange={(e) => set({ tools: e.target.value })}
          aria-invalid={!!errors.tools}
          aria-describedby={describedBy("tools", "q-tools")}
          placeholder="e.g. Excel, email, a paper form"
          className={`${inputClass} ${errors.tools ? inputErrorClass : ""}`}
        />
        {err("tools", "q-tools")}
      </div>

      <div className="rounded-md border border-[#B8860B] bg-[#FCEFCB] p-5">
        <Choice
          legend="7. Does it involve personal information about staff or students, or financial information? *"
          hint="This affects how carefully we handle it. If yes, we do extra checks before anything is built."
          name="q-data" options={DATA_ANSWERS} value={answers.data}
          onChange={(v) => set({ data: v as IntakeAnswers["data"] })} error={errors.data}
        />
      </div>

      <div className="flex flex-col gap-4 border-t border-[#C4C4C4] pt-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#4A4A4A]">Optional: it helps us to know</p>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="q-owner" className={labelClass}>8. Who in your area could own and test a solution?</label>
            <select id="q-owner" value={answers.businessOwnerId} onChange={(e) => set({ businessOwnerId: e.target.value })} className={inputClass}>
              <option value="">Not sure yet</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>{p.full_name}{p.department ? ` (${p.department})` : ""}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="q-deadline" className={labelClass}>9. Is there a deadline, or a reason it is urgent?</label>
            <input id="q-deadline" value={answers.deadline} onChange={(e) => set({ deadline: e.target.value })}
              placeholder="e.g. a new process starts in March" className={inputClass} />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={saving} className={primaryButtonClass}>{saving ? "Sending…" : "Submit idea"}</button>
          <button type="button" onClick={saveDraft} className={secondaryButtonClass}>Save and finish later</button>
        </div>
        <p className={hintClass}>You can follow it any time in My requests.</p>
        <p aria-live="polite" className="text-sm">{message}</p>
      </div>
    </form>
  );
}

function Choice({
  legend,
  hint,
  name,
  options,
  value,
  onChange,
  error,
}: {
  legend: string;
  hint?: string;
  name: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <fieldset className="flex flex-col gap-2" aria-invalid={!!error} aria-describedby={error ? `${name}-error` : undefined}>
      <legend className={`${labelClass} mb-2`}>{legend}</legend>
      {hint && <p className={`${hintClass} -mt-1`}>{hint}</p>}
      <div className="flex flex-wrap gap-3">
        {options.map((o, i) => (
          <label key={o} className={pillClass}>
            <input id={`${name}-${i}`} type="radio" name={name} value={o} checked={value === o} onChange={() => onChange(o)} className="accent-[#3A2658]" />
            {o}
          </label>
        ))}
      </div>
      {error && <p id={`${name}-error`} className={errorTextClass}>{error}</p>}
    </fieldset>
  );
}
