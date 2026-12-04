"use client";

import { useState } from "react";
import { useStore } from "@/components/store/store-provider";
import { RuleError, escalate, recordDecision } from "@/lib/store/actions";
import { labelFor } from "@/lib/settings";
import type { Opportunity, Outcome } from "@/lib/store/types";

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F]";
const inputClass = `w-full rounded-md border border-[#767676] bg-white px-3 py-2 text-sm text-[#141414] placeholder:text-[#5E5E5E] ${focusRing}`;
const pillClass =
  "inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#767676] bg-white px-4 py-2 text-sm has-[:checked]:border-2 has-[:checked]:border-[#3A2658] has-[:checked]:bg-[#EFEBF5] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#B62E5F]";

type Choice = "accepted" | "needs_information" | "deferred" | "close" | "escalate";
const CHOICES: [Choice, string][] = [
  ["accepted", "Approve"],
  ["needs_information", "Ask for more information"],
  ["deferred", "Defer"],
  ["close", "Close"],
  ["escalate", "Forward to the Director"],
];
const CLOSE_TYPES: [Outcome, string][] = [
  ["declined", "Declined"],
  ["duplicate", "Duplicate"],
  ["redirected", "Another team's work"],
  ["no_build_required", "Solved without building"],
];

export function DecisionForm({
  item,
  panel = false,
  suggested,
}: {
  item: Opportunity;
  panel?: boolean; // the triage panel records who was present
  suggested?: { outcome: Outcome; reason_text: string } | null;
}) {
  const { data, me, run } = useStore();
  const firstChoice: Choice = suggested
    ? ["declined", "duplicate", "redirected", "no_build_required"].includes(suggested.outcome) ? "close" : (suggested.outcome as Choice)
    : "accepted";
  const [choice, setChoice] = useState<Choice>(firstChoice);
  const [closeType, setCloseType] = useState<Outcome>(
    suggested && ["declined", "duplicate", "redirected", "no_build_required"].includes(suggested.outcome) ? suggested.outcome : "declined",
  );
  const outcome: Outcome | null = choice === "escalate" ? null : choice === "close" ? closeType : choice;
  const codes = data.reasonCodes.filter((r) => r.outcome === outcome);
  const [reasonCode, setReasonCode] = useState("");
  const [reasonText, setReasonText] = useState(suggested?.reason_text ?? "");
  const [revisitOn, setRevisitOn] = useState("");
  const [engineerId, setEngineerId] = useState(item.engineer_id ?? "");
  const [ownerId, setOwnerId] = useState(item.business_owner_id ?? "");
  const [duplicateOf, setDuplicateOf] = useState(item.duplicate_of ?? "");
  const team = data.people.filter((p) => ["dpm", "triage", "engineer"].includes(data.roles[p.id]));
  const [present, setPresent] = useState<string[]>(panel && me ? [me.person.full_name] : []);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const engineers = data.people.filter((p) => data.roles[p.id] === "engineer");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!me) return;
    try {
      if (choice === "escalate") {
        run((d) => escalate(d, item.ref, reasonText));
        setMessage({ ok: true, text: "Forwarded to the Director. It stays in Review with an Escalated flag." });
        return;
      }
      if (panel && present.length === 0) throw new RuleError("Tick who is at the meeting.");
      const code = reasonCode || codes[0]?.code || "";
      run((d) =>
        recordDecision(d, me.person.id, {
          ref: item.ref,
          outcome: outcome!,
          reason_code: code,
          reason_text: reasonText,
          revisit_on: revisitOn || null,
          ...(outcome === "accepted" ? { engineer_id: engineerId || null, business_owner_id: ownerId || null } : {}),
          ...(outcome === "duplicate" ? { duplicate_of: duplicateOf || null } : {}),
          ...(panel ? { panel: present } : {}),
        }, new Date()),
      );
      setMessage({ ok: true, text: "Decision recorded. The requester sees it, with your reason, in My requests." });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof RuleError ? err.message : "The decision was not saved." });
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <fieldset>
        <legend className="mb-2 font-semibold">{panel ? "The panel's decision" : "Decision"}</legend>
        <div className="flex flex-wrap gap-2">
          {CHOICES.map(([key, label]) => (
            <label key={key} className={pillClass}>
              <input type="radio" name={`choice-${item.ref}`} checked={choice === key} onChange={() => { setChoice(key); setReasonCode(""); }} className="accent-[#3A2658]" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {choice === "close" && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Why is it closing?</legend>
          <div className="flex flex-wrap gap-2">
            {CLOSE_TYPES.map(([key, label]) => (
              <label key={key} className={pillClass}>
                <input type="radio" name={`close-${item.ref}`} checked={closeType === key} onChange={() => { setCloseType(key); setReasonCode(""); }} className="accent-[#3A2658]" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {choice !== "escalate" && (
          <div className="flex flex-col gap-1">
            <label htmlFor={`code-${item.ref}`} className="text-sm font-semibold">Reason</label>
            <select id={`code-${item.ref}`} value={reasonCode || codes[0]?.code || ""} onChange={(e) => setReasonCode(e.target.value)} className={inputClass}>
              {codes.map((c) => <option key={c.code} value={c.code}>{labelFor(c.code)}</option>)}
            </select>
          </div>
        )}
        {outcome === "accepted" && (
          <div className="flex flex-col gap-1">
            <label htmlFor={`eng-${item.ref}`} className="text-sm font-semibold">Assign an engineer</label>
            <select id={`eng-${item.ref}`} value={engineerId} onChange={(e) => setEngineerId(e.target.value)} className={inputClass}>
              <option value="">Not yet</option>
              {engineers.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
            </select>
          </div>
        )}
        {outcome === "accepted" && (
          <div className="flex flex-col gap-1">
            <label htmlFor={`owner-${item.ref}`} className="text-sm font-semibold">Business owner</label>
            <select id={`owner-${item.ref}`} value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className={inputClass}>
              <option value="">Not confirmed yet</option>
              {data.people.filter((p) => data.roles[p.id] === "requester").map((p) => (
                <option key={p.id} value={p.id}>{p.full_name}{p.department ? ` (${p.department})` : ""}</option>
              ))}
            </select>
          </div>
        )}
        {outcome === "deferred" && (
          <div className="flex flex-col gap-1">
            <label htmlFor={`revisit-${item.ref}`} className="text-sm font-semibold">Look at it again by</label>
            <input id={`revisit-${item.ref}`} type="date" value={revisitOn} onChange={(e) => setRevisitOn(e.target.value)} className={inputClass} />
          </div>
        )}
        {outcome === "duplicate" && (
          <div className="flex flex-col gap-1">
            <label htmlFor={`dup-${item.ref}`} className="text-sm font-semibold">Duplicate of</label>
            <select id={`dup-${item.ref}`} value={duplicateOf} onChange={(e) => setDuplicateOf(e.target.value)} className={inputClass}>
              <option value="">Choose the original request</option>
              {data.opportunities.filter((o) => o.ref !== item.ref).map((o) => <option key={o.ref} value={o.ref}>{o.ref}: {o.title}</option>)}
            </select>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`text-${item.ref}`} className="text-sm font-semibold">
          {choice === "escalate" ? "Note for the Director" : choice === "needs_information" ? "Your question for the requester (required)" : "Reason the requester will see (required)"}
        </label>
        <textarea id={`text-${item.ref}`} value={reasonText} onChange={(e) => setReasonText(e.target.value)}
          placeholder="Explain it in plain words." className={`${inputClass} min-h-20`} />
      </div>

      {panel && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Panel members present</legend>
          <div className="flex flex-wrap gap-2">
            {team.map((p) => (
              <label key={p.id} className={pillClass}>
                <input type="checkbox" checked={present.includes(p.full_name)} className="accent-[#3A2658]"
                  onChange={(e) => setPresent((list) => (e.target.checked ? [...list, p.full_name] : list.filter((n) => n !== p.full_name)))} />
                {p.full_name}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className={`rounded-md bg-[#B62E5F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9A2650] ${focusRing}`}>
          {choice === "escalate" ? "Forward to the Director" : "Record decision"}
        </button>
        <p className="text-sm text-[#4A4A4A]">Decisions can&apos;t be edited afterwards; a new decision is added instead.</p>
      </div>
      <p aria-live="polite" className={`text-sm ${message?.ok ? "text-[#1E6B30]" : "text-[#A30C05]"}`}>{message?.text}</p>
    </form>
  );
}
