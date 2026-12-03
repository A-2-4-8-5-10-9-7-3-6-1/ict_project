"use client";

import { useMemo, useState } from "react";
import { STAGES, daysSince, type PipelineRequest } from "@/lib/pipeline";
import { CountTiles } from "./count-tiles";
import { StageColumn } from "./stage-column";

type View = "board" | "table";

export function PipelineBoard({ requests, now }: { requests: PipelineRequest[]; now: number }) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>("board");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return requests;
    return requests.filter((r) =>
      [r.title, r.business_area, r.owner ?? "", r.ref, r.jira_key ?? ""].some((v) => v.toLowerCase().includes(q)),
    );
  }, [requests, query]);

  return (
    <div className="flex flex-col gap-6">
      <CountTiles requests={requests} now={now} />

      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="pipeline-search" className="text-sm font-medium text-[#141414]">
            Search requests
          </label>
          <input
            id="pipeline-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Title, area, owner or reference"
            className="w-80 rounded-md border border-[#767676] px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F]"
          />
        </div>

        <div role="group" aria-label="View" className="flex overflow-hidden rounded-md border border-[#3A2658]">
          {(["board", "table"] as View[]).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`px-4 py-2 text-sm font-medium capitalize focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F] ${
                view === v ? "bg-[#3A2658] text-white" : "bg-white text-[#3A2658]"
              }`}
            >
              {v}
            </button>
          ))}
        </div>

        <div className="ml-auto flex gap-2">
          <button type="button" className="rounded-md border border-[#3A2658] px-4 py-2 text-sm font-medium text-[#3A2658]">
            + Add several ideas
          </button>
          <button type="button" className="rounded-md bg-[#B62E5F] px-4 py-2 text-sm font-medium text-white">
            + New opportunity
          </button>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {shown.length} of {requests.length} requests shown
      </p>

      {view === "board" ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STAGES.map((stage) => (
            <StageColumn key={stage} stage={stage} requests={shown.filter((r) => r.stage === stage)} now={now} />
          ))}
        </div>
      ) : (
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">All requests</caption>
          <thead>
            <tr className="border-b-2 border-[#3A2658] text-left text-[#3A2658]">
              <th scope="col" className="py-2 pr-4">Ref</th>
              <th scope="col" className="py-2 pr-4">Title</th>
              <th scope="col" className="py-2 pr-4">Area</th>
              <th scope="col" className="py-2 pr-4">Owner</th>
              <th scope="col" className="py-2 pr-4">Stage</th>
              <th scope="col" className="py-2 pr-4">Days in stage</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className="border-b border-[#D9D9D9]">
                <td className="py-2 pr-4">{r.ref}</td>
                <td className="py-2 pr-4 font-medium">{r.title}</td>
                <td className="py-2 pr-4">{r.business_area}</td>
                <td className="py-2 pr-4">{r.owner ?? "No owner yet"}</td>
                <td className="py-2 pr-4">{r.stage}</td>
                <td className="py-2 pr-4">{daysSince(r.stage_changed_at, now)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
