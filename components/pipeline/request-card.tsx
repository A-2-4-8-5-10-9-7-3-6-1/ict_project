import Link from "next/link";
import { cardLabel, daysSince, flagsFor, isOverdue, type PipelineRequest } from "@/lib/pipeline";
import { FlagChip } from "./flag-chip";

// One card on the board. It is a link to the request's assessment screen
// (/pipeline/AIF-014, scoring-screen branch), so it works with the keyboard.
export function RequestCard({ request, now }: { request: PipelineRequest; now: number }) {
  const overdue = isOverdue(request, now);
  const days = daysSince(request.status_since, now);
  const flags = flagsFor(request, now);

  return (
    <li>
      <Link
        href={`/pipeline/${request.ref}`}
        // The accessible name includes the owner, Jira key and every flag (TC-38)
        aria-label={cardLabel(request, now)}
        className={`block w-full rounded-md border bg-white p-3 text-left shadow-sm transition hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F] ${
          overdue ? "border-2 border-[#DA1007]" : "border-[#8A8A8A]"
        }`}
      >
        <p className="text-xs text-[#5E5E5E]">
          {request.ref}
          {request.jira_key ? ` · Jira ${request.jira_key}` : ""}
        </p>
        <p className="mt-1 font-semibold leading-snug text-[#141414]">{request.title}</p>
        <p className="mt-1 text-sm text-[#5E5E5E]">
          {request.department} · {request.owner ?? "No owner yet"}
        </p>
        <p className="mt-1 text-sm text-[#141414]">In this stage: {days} {days === 1 ? "day" : "days"}</p>
        {request.status_detail && <p className="mt-1 text-sm text-[#4A4A4A]">{request.status_detail}</p>}
        {flags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1" aria-hidden="true">
            {flags.map((f) => (
              <FlagChip key={f.label} flag={f} />
            ))}
          </div>
        )}
      </Link>
    </li>
  );
}
