"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { RolePage } from "@/components/store/app-frame";
import { useStore } from "@/components/store/store-provider";
import { ProgressSteps } from "@/components/requester/progress-steps";
import { chipBase, primaryButtonClass, secondaryButtonClass, STAGE_CHIP_CLASS } from "@/components/requester/styles";
import { stepsFor } from "@/lib/requests";
import { toMyRequest } from "@/lib/store/views";

export default function ConfirmationPage() {
  return (
    <Suspense fallback={null}>
      <ConfirmationPageInner />
    </Suspense>
  );
}

function ConfirmationPageInner() {
  const { data } = useStore();
  const params = useParams<{ ref: string }>();
  const ref = decodeURIComponent(params.ref).toUpperCase();

  return (
    <RolePage roles={["requester", "dpm"]} active="/submit" message="This confirmation is for the person who submitted the idea.">
      {(me) => {
        const o = data.opportunities.find((x) => x.ref === ref && (x.requester_id === me.person.id || me.role === "dpm"));
        if (!o) return <p role="status">We couldn&apos;t find that request. <Link href="/my-requests" className="underline">Go to My requests</Link>.</p>;
        const request = toMyRequest(data, o);
        const rows: [string, string][] = [
          ["Problem", request.description],
          ["Team", request.department],
          ["How often", request.how_often ?? "–"],
          ["People involved", request.people_involved ?? "–"],
          ["Time each time", request.time_each_time ?? "–"],
          ["Tools", request.tools_used ?? "–"],
          ["Personal or financial data",
            request.personal_data === true ? "Yes. We will do extra checks before anything is built."
              : request.personal_data === false ? "No" : "Not sure. We will check this with you."],
          ["Could own and test it", request.business_owner ?? "Not given"],
          ["Deadline or urgency", request.deadline_note ?? "None given"],
        ];
        return (
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-8">
            <header className="flex items-start gap-5">
              <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#3A2658] text-2xl text-white">✓</span>
              <div>
                <h1 className="text-4xl font-bold">Thanks, we&apos;ve got your idea</h1>
                <p className="mt-2 text-lg text-[#4A4A4A]">
                  Your reference is <strong className="text-[#141414]">{request.ref}</strong>. You can follow it any time in My requests.
                </p>
              </div>
            </header>
            <section aria-label="Status" className="flex flex-col gap-5 rounded-md border-t-[6px] border-[#F3C148] bg-[#F4F4F4] p-6">
              <p className="flex flex-wrap items-center gap-3 text-sm">
                <span className="font-medium text-[#4A4A4A]">Status</span>
                <span className={`${chipBase} ${STAGE_CHIP_CLASS[request.stage]}`}>{request.stage}</span>
                The AI Foundry team will look at your idea and tell you the decision and why.
              </p>
              <ProgressSteps steps={stepsFor(request.stage)} />
            </section>
            <section aria-labelledby="told-us">
              <h2 id="told-us" className="mb-3 text-xl font-bold">What you told us</h2>
              <dl className="border-t border-[#8A8A8A]">
                {rows.map(([label, value]) => (
                  <div key={label} className="grid gap-2 border-b border-[#8A8A8A] py-3 md:grid-cols-[280px_1fr]">
                    <dt className="font-semibold">{label}</dt>
                    <dd className="whitespace-pre-line">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <div className="flex flex-wrap gap-3">
              <Link href={`/my-requests?ref=${request.ref}`} className={primaryButtonClass}>Go to My requests</Link>
              <Link href="/submit" className={secondaryButtonClass}>Submit another idea</Link>
            </div>
          </div>
        );
      }}
    </RolePage>
  );
}
