"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RolePage } from "@/components/store/app-frame";
import { useStore } from "@/components/store/store-provider";
import { ProgressSteps } from "@/components/requester/progress-steps";
import { ReplyForm } from "@/components/requester/reply-form";
import { chipBase, focusRing, primaryButtonClass, STAGE_CHIP_CLASS } from "@/components/requester/styles";
import { myRequests, type MyRequest } from "@/lib/store/views";
import {
  OUTCOME_WORDS,
  formatDate,
  latestDecision,
  newestFirst,
  openQuestion,
  statusWords,
  stepsFor,
} from "@/lib/requests";

type Show = "all" | "open" | "closed";

export default function MyRequestsPage() {
  return (
    <Suspense fallback={null}>
      <RolePage roles={["requester", "dpm"]} active="/my-requests" message="My requests is for the people who submit ideas.">
        {(me) => <MyRequestsScreen personId={me.person.id} />}
      </RolePage>
    </Suspense>
  );
}

function wordsFor(r: MyRequest) {
  const decision = latestDecision(r.decisions);
  return statusWords(r.stage, {
    liveSince: formatDate(r.status_since),
    revisitOn: decision?.revisit_on ? formatDate(decision.revisit_on) : null,
    reason: decision ? OUTCOME_WORDS[decision.outcome] : null,
  });
}

function MyRequestsScreen({ personId }: { personId: string }) {
  const { data } = useStore();
  const params = useSearchParams();
  const requests = myRequests(data, personId);
  const showParam = params.get("show");
  const show: Show = showParam === "open" || showParam === "closed" ? showParam : "all";
  const wanted = params.get("ref")?.toUpperCase();
  const listed = requests.filter((r) => (show === "all" ? true : show === "closed" ? r.stage === "Closed" : r.stage !== "Closed"));
  const chosen = requests.find((r) => r.ref === wanted) ?? requests.find((r) => r.stage === "Paused") ?? requests[0] ?? null;

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
      <section aria-labelledby="my-requests-heading" className="flex flex-col gap-5">
        <header className="flex flex-col gap-2">
          <h1 id="my-requests-heading" className="text-4xl font-bold">My requests</h1>
          <p className="text-[#4A4A4A]">Only you can see these. {requests.length} {requests.length === 1 ? "request" : "requests"}.</p>
        </header>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Show</span>
          {(["all", "open", "closed"] as Show[]).map((s) => (
            <Link key={s} href={`/my-requests?show=${s}${chosen ? `&ref=${chosen.ref}` : ""}`} aria-current={show === s ? "true" : undefined}
              className={`rounded-full border px-4 py-1 text-sm font-medium capitalize ${focusRing} ${
                show === s ? "border-[#3A2658] bg-[#3A2658] text-white" : "border-[#767676] bg-white text-[#141414]"}`}>
              {s}
            </Link>
          ))}
          <Link href="/submit" className={`ml-auto ${primaryButtonClass} px-4 py-2 text-sm`}>+ Submit an idea</Link>
        </div>
        {listed.length === 0 && (
          <p className="text-[#4A4A4A]">{requests.length === 0 ? "You haven't submitted any ideas yet." : "No requests here."}</p>
        )}
        <ul className="flex flex-col gap-3">
          {listed.map((r) => {
            const words = wordsFor(r);
            const isChosen = chosen?.ref === r.ref;
            return (
              <li key={r.ref}>
                <Link href={`/my-requests?show=${show}&ref=${r.ref}`} aria-current={isChosen ? "true" : undefined}
                  className={`block rounded-md border p-5 ${focusRing} ${isChosen ? "border-2 border-[#3A2658] bg-[#EFEBF5]" : "border-[#8A8A8A] bg-white hover:bg-[#F4F4F4]"}`}>
                  <span className="flex items-start justify-between gap-3">
                    <span className="text-lg font-semibold leading-snug">{r.title}</span>
                    <span className={`${chipBase} shrink-0 ${STAGE_CHIP_CLASS[r.stage]}`}>{r.stage}</span>
                  </span>
                  <span className="mt-1 block text-sm text-[#5E5E5E]">{r.ref} · Submitted {formatDate(r.submitted_on)}</span>
                  <span className={`mt-3 block ${r.stage === "Paused" ? "font-semibold" : ""}`}>{words.now}</span>
                  <span className="block text-sm text-[#4A4A4A]">{words.next}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      {chosen && <RequestDetail request={chosen} />}
    </div>
  );
}

function RequestDetail({ request }: { request: MyRequest }) {
  const question = request.stage === "Paused" ? openQuestion(request.decisions) : null;
  const decision = latestDecision(request.decisions);
  const words = wordsFor(request);

  // History: submitted, then every decision, oldest first
  const history = [
    { date: request.submitted_on, text: "You submitted the idea" },
    ...newestFirst(request.decisions)
      .reverse()
      .map((d) => ({
        date: d.decided_at,
        text:
          d.outcome === "deferred" && d.revisit_on
            ? `Deferred: we'll look at it again by ${formatDate(d.revisit_on)}`
            : OUTCOME_WORDS[d.outcome] ?? d.outcome,
      })),
  ];

  return (
    <section aria-labelledby="detail-heading" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm text-[#5E5E5E]">{request.ref} · Submitted {formatDate(request.submitted_on)}</p>
        <h2 id="detail-heading" className="text-3xl font-bold leading-tight">{request.title}</h2>
        <p>
          <span className={`${chipBase} ${STAGE_CHIP_CLASS[request.stage]}`}>
            {request.stage}: {words.now.replace(/\.$/, "")}
          </span>
        </p>
      </header>

      <ProgressSteps steps={stepsFor(request.stage)} />

      {request.stage === "Paused" && (
        <div className="flex flex-col gap-4 rounded-md border border-[#B8860B] bg-[#FCEFCB] p-6">
          <h3 className="text-xl font-bold">We need a bit more information</h3>
          {question ? (
            <>
              <p className="text-sm text-[#4A4A4A]">The AI Foundry team asked on {formatDate(question.decided_at)}:</p>
              <blockquote className="rounded-md bg-white p-4 italic">&ldquo;{question.reason_text}&rdquo;</blockquote>
            </>
          ) : (
            <p className="text-sm">{request.status_detail ?? "The AI Foundry team will contact you with a question."}</p>
          )}
          <ReplyForm requestRef={request.ref} />
        </div>
      )}

      <section aria-labelledby="decision-heading" className="flex flex-col gap-2">
        <h3 id="decision-heading" className="text-xl font-bold">Decision</h3>
        {decision ? (
          <>
            <p className="font-semibold">
              {OUTCOME_WORDS[decision.outcome]} on {formatDate(decision.decided_at)}
            </p>
            <p>Why: {decision.reason_text}</p>
          </>
        ) : (
          <p className="text-[#4A4A4A]">Not made yet. When it is, you will see the decision and the reason here.</p>
        )}
        <p className="text-sm text-[#4A4A4A]">{words.next}</p>
      </section>

      <section aria-labelledby="history-heading" className="flex flex-col gap-2">
        <h3 id="history-heading" className="text-xl font-bold">History</h3>
        <ul className="flex flex-col gap-1">
          {history.map((h, i) => (
            <li key={i} className="flex gap-3">
              <span className="w-28 shrink-0 text-[#4A4A4A]">{formatDate(h.date)}</span>
              <span>{h.text}</span>
            </li>
          ))}
          {request.status_detail && request.stage !== "Paused" && (
            <li className="flex gap-3">
              <span className="w-28 shrink-0 text-[#4A4A4A]">{formatDate(request.status_since)}</span>
              <span>Latest: {request.status_detail}</span>
            </li>
          )}
        </ul>
      </section>
    </section>
  );
}
