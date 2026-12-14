"use client";

// Route: /benefits (proposed wireframe 10) - post-implementation benefits review.
// The Digital Project Manager checks what each Live solution actually saved.
// ?tab=due|reviewed|all filters the list; ?ref=AIF-001 chooses a solution.

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RolePage } from "@/components/store/app-frame";
import { useStore } from "@/components/store/store-provider";
import { ReviewForm } from "@/components/benefits/review-form";
import { inTab, type LiveSolution, type Tab } from "@/lib/benefits";
import { personName } from "@/lib/store/views";
import { formatDate } from "@/lib/requests";
import type { Data } from "@/lib/store/types";

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F]";
const TABS: [Tab, string][] = [["due", "Check due"], ["reviewed", "Reviewed"], ["all", "All live"]];
const ORDER = ["Efficiency", "Financial", "Service", "Risk reduction", "Data", "Strategic"];

function liveSolutions(data: Data): LiveSolution[] {
  return data.opportunities
    .filter((o) => o.stage === "Live")
    .sort((a, b) => a.status_since.localeCompare(b.status_since))
    .map((o) => ({
      ref: o.ref, title: o.title, department: o.department, live_since: o.status_since, status_detail: o.status_detail,
      business_owner: personName(data, o.business_owner_id),
      benefits: data.benefits.filter((b) => b.ref === o.ref).sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category)),
    }));
}

export default function BenefitsPage() {
  return (
    <Suspense fallback={null}>
      <RolePage roles={["dpm"]} active="/benefits" message="The benefits review is for the Digital Project Manager. The totals are on the Governance summary.">
        {() => <Benefits />}
      </RolePage>
    </Suspense>
  );
}

function Benefits() {
  const { data } = useStore();
  const params = useSearchParams();
  const solutions = liveSolutions(data);
  const tabParam = params.get("tab");
  const tab: Tab = tabParam === "reviewed" || tabParam === "all" ? tabParam : "due";
  const listed = solutions.filter((s) => inTab(s, tab));
  const chosen = listed.find((s) => s.ref === params.get("ref")?.toUpperCase()) ?? listed[0] ?? null;

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">Benefits</h1>
        <p className="text-[#4A4A4A]">Live solutions: what we expected each to save, and what it actually saved.</p>
      </header>
      <div className="grid gap-10 lg:grid-cols-[380px_minmax(0,1fr)]">
        <section aria-label="Live solutions" className="flex flex-col gap-4">
          <nav aria-label="Filter" className="flex flex-wrap gap-2">
            {TABS.map(([key, label]) => (
              <Link key={key} href={`/benefits?tab=${key}`} aria-current={tab === key ? "true" : undefined}
                className={`rounded-full border px-4 py-1 text-sm font-medium ${focusRing} ${tab === key ? "border-[#3A2658] bg-[#3A2658] text-white" : "border-[#767676] bg-white"}`}>
                {label} ({solutions.filter((s) => inTab(s, key)).length})
              </Link>
            ))}
          </nav>
          {listed.length === 0 && <p className="text-sm text-[#4A4A4A]">Nothing here.</p>}
          <ul className="flex flex-col gap-3">
            {listed.map((s) => (
              <li key={s.ref}>
                <Link href={`/benefits?tab=${tab}&ref=${s.ref}`} aria-current={chosen?.ref === s.ref ? "true" : undefined}
                  className={`block rounded-md border p-4 ${focusRing} ${chosen?.ref === s.ref ? "border-2 border-[#3A2658] bg-[#EFEBF5]" : "border-[#8A8A8A] hover:bg-[#F4F4F4]"}`}>
                  <span className="block font-semibold">{s.title}</span>
                  <span className="mt-1 block text-sm text-[#4A4A4A]">{s.ref} · Live since {formatDate(s.live_since)} · Owner: {s.business_owner ?? "not named"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {chosen && (
          <section aria-labelledby="review-heading" className="flex flex-col gap-4">
            <p className="text-sm text-[#5E5E5E]">{chosen.ref} · {chosen.department} · Live since {formatDate(chosen.live_since)}</p>
            <h2 id="review-heading" className="text-2xl font-bold">Post-implementation review: {chosen.title}</h2>
            <p className="text-sm text-[#4A4A4A]">Ask the business owner what changed. Leave &quot;Actual&quot; empty if you don&apos;t know yet: empty is not zero.</p>
            {chosen.status_detail?.startsWith("Benefits review") && <p className="rounded-md bg-[#F4F4F4] p-3 text-sm">Last review: {chosen.status_detail}</p>}
            <ReviewForm key={chosen.ref} solution={chosen} />
          </section>
        )}
      </div>
    </>
  );
}
