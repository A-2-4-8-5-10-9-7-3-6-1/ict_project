"use client";

import Link from "next/link";
import { RolePage } from "@/components/store/app-frame";
import { SubmitForm } from "@/components/requester/submit-form";
import { useStore } from "@/components/store/store-provider";

const NOT_BUSINESS_TEAMS = ["LSBU Digital", "Finance and Infrastructure Panel"];

export default function SubmitPage() {
  const { data } = useStore();
  const teams = [...new Set(data.people.map((p) => p.department).filter((d): d is string => !!d && !NOT_BUSINESS_TEAMS.includes(d)))].sort();

  return (
    <RolePage roles={["requester", "dpm"]} active="/submit" message="Ideas are submitted by LSBU staff (requesters) or the Digital Project Manager.">
      {(me) => (
        <div className="mx-auto grid w-full max-w-6xl gap-12 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex flex-col gap-6">
            <header className="flex flex-col gap-3">
              <h1 className="text-4xl font-bold">Tell us about a problem</h1>
              <p className="text-lg text-[#4A4A4A]">
                Use your own words. You don&apos;t need any technical knowledge, and you don&apos;t need to know what kind
                of solution you need. If we need more detail, we&apos;ll ask you.
              </p>
              <p className="text-sm text-[#5E5E5E]">* We need these answers to make a first decision. The rest are optional.</p>
            </header>
            <SubmitForm
              teams={teams}
              people={data.people}
              myTeam={me.person.department}
              askingAs={`${me.person.full_name}${me.person.department ? `, ${me.person.department}` : ""}`}
            />
          </div>
          <WhatHappensNext />
        </div>
      )}
    </RolePage>
  );
}

function WhatHappensNext() {
  const steps = [
    ["We confirm we have it", "You get a reference number straight away."],
    ["We may ask for more detail", "Your idea is paused, not lost, while we talk."],
    ["You hear the decision and why", "In My requests."],
    ["You hear when it is delivered", "If it goes ahead."],
  ];
  return (
    <aside aria-labelledby="next-heading" className="h-fit rounded-md border-t-[6px] border-[#F3C148] bg-[#F4F4F4] p-6">
      <h2 id="next-heading" className="text-lg font-bold">What happens next</h2>
      <ol className="mt-4 flex flex-col gap-4">
        {steps.map(([title, text], i) => (
          <li key={title} className="flex gap-3">
            <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#3A2658] text-sm font-bold text-white">{i + 1}</span>
            <span>
              <span className="block font-semibold">{title}</span>
              <span className="block text-sm text-[#4A4A4A]">{text}</span>
            </span>
          </li>
        ))}
      </ol>
      <hr className="my-5 border-[#C4C4C4]" />
      <Link href="/my-requests" className="font-semibold text-[#B62E5F] underline underline-offset-4">Track it any time in My requests</Link>
    </aside>
  );
}
