import type { PipelineRequest, Stage } from "@/lib/pipeline";
import { RequestCard } from "./request-card";

const HINTS: Record<Stage, string> = {
  Review: "New ideas waiting for a decision",
  "In progress": "Approved and being built",
  Live: "In use by the business",
  Paused: "Waiting for the requester",
  Deferred: "Worth doing, not now",
  Closed: "Not going ahead, with a reason",
};

export function StageColumn({
  stage,
  requests,
  now,
}: {
  stage: Stage;
  requests: PipelineRequest[];
  now: number;
}) {
  const id = `stage-${stage.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <section aria-labelledby={id} className="flex w-72 shrink-0 flex-col rounded-lg bg-[#F4F4F4] p-3">
      <h2 id={id} className="flex items-center justify-between font-semibold text-[#3A2658]">
        {stage}
        <span className="rounded-full bg-white px-2 text-sm text-[#141414]">{requests.length}</span>
      </h2>
      <p className="mb-3 text-xs text-[#5E5E5E]">{HINTS[stage]}</p>
      {requests.length === 0 ? (
        <p className="rounded-md border border-dashed border-[#BDBDBD] p-3 text-sm text-[#5E5E5E]">
          Nothing here yet
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {requests.map((r) => (
            <RequestCard key={r.id} request={r} now={now} />
          ))}
        </ul>
      )}
    </section>
  );
}
