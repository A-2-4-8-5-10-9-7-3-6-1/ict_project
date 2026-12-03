import { daysSince, flagsFor, isOverdue, type PipelineRequest } from "@/lib/pipeline";
import { FlagChip } from "./flag-chip";

export function RequestCard({ request, now }: { request: PipelineRequest; now: number }) {
  const overdue = isOverdue(request, now);
  const days = daysSince(request.stage_changed_at, now);
  const flags = flagsFor(request, now);

  return (
    <li>
      {/* A real link/button so the card is reachable by keyboard; the triage panel (LAF-42) opens from here. */}
      <button
        type="button"
        className={`w-full rounded-md border bg-white p-3 text-left shadow-sm transition hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F] ${
          overdue ? "border-2 border-[#DA1007]" : "border-[#D9D9D9]"
        }`}
        aria-label={`${request.title}, ${request.business_area}, ${days} days in ${request.stage}${overdue ? ", no update for 14 days or more" : ""}`}
      >
        <p className="text-xs text-[#5E5E5E]">
          {request.ref}
          {request.jira_key ? ` · Jira ${request.jira_key}` : ""}
        </p>
        <p className="mt-1 font-semibold leading-snug text-[#141414]">{request.title}</p>
        <p className="mt-1 text-sm text-[#5E5E5E]">
          {request.business_area} · {request.owner ?? "No owner yet"}
        </p>
        <p className="mt-1 text-sm text-[#141414]">In this stage: {days} {days === 1 ? "day" : "days"}</p>
        {flags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {flags.map((f) => (
              <FlagChip key={f.label} flag={f} />
            ))}
          </div>
        )}
      </button>
    </li>
  );
}
