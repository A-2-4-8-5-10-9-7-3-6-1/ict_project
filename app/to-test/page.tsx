"use client";

// Route: /to-test (proposed wireframe 08) - "Please test". The business owner
// tries the solution before it goes live, and either passes it or sends it back.
// Nothing can go Live until the business owner has tested it.

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RolePage } from "@/components/store/app-frame";
import { useStore } from "@/components/store/store-provider";
import { focusRing, inputClass, pillClass, primaryButtonClass } from "@/components/requester/styles";
import { RuleError, ownerTestResult } from "@/lib/store/actions";
import type { Opportunity } from "@/lib/store/types";

const CHECKS = [
  "It does what was asked for, with a normal example",
  "It handles an unusual case sensibly (or tells someone)",
  "Your team can use it without help",
  "Nothing needs fixing by hand afterwards",
];

export default function ToTestPage() {
  return (
    <Suspense fallback={null}>
      <RolePage roles={["requester"]} active="/to-test" message="Testing is done by the business owner of each solution.">
        {(me) => <ToTest personId={me.person.id} />}
      </RolePage>
    </Suspense>
  );
}

function ToTest({ personId }: { personId: string }) {
  const { data } = useStore();
  const params = useSearchParams();
  const mine = data.opportunities.filter((o) => o.business_owner_id === personId && o.stage === "In progress");
  const chosen = mine.find((o) => o.ref === params.get("ref")?.toUpperCase()) ?? mine[0] ?? null;

  if (mine.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
        <h1 className="text-3xl font-bold">To test</h1>
        <p className="text-[#4A4A4A]">Nothing is waiting for you to test. When you are the business owner of a solution, it appears here before it goes live.</p>
      </div>
    );
  }
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {mine.length > 1 && (
        <nav aria-label="Solutions to test" className="flex flex-wrap gap-2">
          {mine.map((o) => (
            <Link key={o.ref} href={`/to-test?ref=${o.ref}`} aria-current={o.ref === chosen?.ref ? "true" : undefined}
              className={`rounded-full border px-4 py-1 text-sm ${focusRing} ${o.ref === chosen?.ref ? "border-[#3A2658] bg-[#3A2658] text-white" : "border-[#767676]"}`}>
              {o.ref}
            </Link>
          ))}
        </nav>
      )}
      {chosen && <TestForm key={chosen.ref} item={chosen} personId={personId} />}
    </div>
  );
}

function TestForm({ item, personId }: { item: Opportunity; personId: string }) {
  const { run } = useStore();
  const [ticked, setTicked] = useState<boolean[]>(CHECKS.map(() => false));
  const [result, setResult] = useState<"" | "pass" | "fail">("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!result) return setMessage({ ok: false, text: "Choose your result: it works, or something's wrong." });
    try {
      run((d) => ownerTestResult(d, personId, item.ref, result === "pass", note, new Date()));
      setMessage({
        ok: true,
        text: result === "pass" ? "Thank you. The Digital Project Manager can now do the go-live check." : "Sent back. The engineer will fix it and ask you to test again.",
      });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof RuleError ? err.message : "Your result was not saved." });
    }
  }

  return (
    <form onSubmit={send} className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm text-[#5E5E5E]">{item.ref} · You are the business owner</p>
        <h1 className="text-3xl font-bold">Please test: {item.title}</h1>
        <p className="flex items-center gap-3 text-sm">
          <span className="rounded-full border border-[#3A2658] px-3 py-0.5 text-xs font-semibold text-[#3A2658]">
            {item.business_owner_tested ? "Tested" : "Owner testing"}
          </span>
          It goes live only after you say it works.
        </p>
      </header>
      <section aria-labelledby="built" className="rounded-md bg-[#F4F4F4] p-5">
        <h2 id="built" className="font-semibold">What was built</h2>
        <p className="mt-1 whitespace-pre-line text-sm">{item.description}</p>
        {item.status_detail && <p className="mt-2 text-sm text-[#4A4A4A]">Latest from the team: {item.status_detail}</p>}
      </section>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-lg font-bold">Check each of these</legend>
        {CHECKS.map((c, i) => (
          <label key={c} className="flex items-center gap-3">
            <input type="checkbox" checked={ticked[i]} onChange={(e) => setTicked((t) => t.map((v, j) => (j === i ? e.target.checked : v)))} className="h-4 w-4 accent-[#3A2658]" />
            {c}
          </label>
        ))}
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-lg font-bold">Your result</legend>
        <div className="flex flex-wrap gap-3">
          <label className={pillClass}><input type="radio" name="result" checked={result === "pass"} onChange={() => setResult("pass")} className="accent-[#3A2658]" /> It works: ready to go live</label>
          <label className={pillClass}><input type="radio" name="result" checked={result === "fail"} onChange={() => setResult("fail")} className="accent-[#3A2658]" /> Something&apos;s wrong: send it back</label>
        </div>
      </fieldset>
      <div className="flex flex-col gap-2">
        <label htmlFor="whats-wrong" className="font-semibold">What&apos;s wrong? {result === "fail" ? "(required)" : "(if sending it back)"}</label>
        <textarea id="whats-wrong" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Describe what happened and what you expected" className={`${inputClass} min-h-24`} />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className={primaryButtonClass}>Send result</button>
        <p className="text-sm text-[#4A4A4A]">Next: the engineer fixes it and asks you to test again, or it goes to the go-live check.</p>
      </div>
      <p aria-live="polite" className={`text-sm ${message?.ok ? "text-[#1E6B30]" : "text-[#A30C05]"}`}>{message?.text}</p>
    </form>
  );
}
