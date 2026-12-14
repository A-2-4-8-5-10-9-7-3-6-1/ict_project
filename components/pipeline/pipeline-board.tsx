"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  FLAG_FILTERS,
  NO_FILTERS,
  STAGES,
  daysSince,
  matchesFilters,
  optionsFor,
  type FlagFilter,
  type Filters,
  type PipelineRequest,
} from "@/lib/pipeline";
import { CountTiles } from "./count-tiles";
import { StageColumn } from "./stage-column";

type View = "board" | "table";

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F]";
const fieldClass = `rounded-md border border-[#767676] bg-white px-3 py-2 text-sm text-[#141414] placeholder:text-[#5E5E5E] ${focusRing}`;
const labelClass = "text-sm font-medium text-[#141414]";

export function PipelineBoard({
  requests,
  now,
  canAdd,
}: {
  requests: PipelineRequest[];
  now: number;
  canAdd: boolean;
}) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [view, setView] = useState<View>("board");
  const set = (change: Partial<Filters>) => setFilters((f) => ({ ...f, ...change }));

  const departments = useMemo(() => optionsFor(requests, (r) => r.department), [requests]);
  const owners = useMemo(() => optionsFor(requests, (r) => r.owner), [requests]);
  const shown = useMemo(() => requests.filter((r) => matchesFilters(r, filters, now)), [requests, filters, now]);
  const filtered = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);

  return (
    <div className="flex flex-col gap-6">
      <CountTiles requests={requests} now={now} />

      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="pipeline-search" className={labelClass}>Search requests</label>
          <input
            id="pipeline-search"
            type="search"
            value={filters.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder="Title, area, owner or reference"
            className={`w-72 ${fieldClass}`}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="filter-area" className={labelClass}>Business area</label>
          <select id="filter-area" value={filters.department} onChange={(e) => set({ department: e.target.value })} className={fieldClass}>
            <option value="">All areas</option>
            {departments.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="filter-owner" className={labelClass}>Owner</label>
          <select id="filter-owner" value={filters.owner} onChange={(e) => set({ owner: e.target.value })} className={fieldClass}>
            <option value="">All owners</option>
            <option value="none">No owner yet</option>
            {owners.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="filter-flag" className={labelClass}>Flags</label>
          <select id="filter-flag" value={filters.flag} onChange={(e) => set({ flag: e.target.value as FlagFilter })} className={fieldClass}>
            {(Object.keys(FLAG_FILTERS) as FlagFilter[]).map((k) => <option key={k} value={k}>{FLAG_FILTERS[k]}</option>)}
          </select>
        </div>

        {filtered && (
          <button type="button" onClick={() => setFilters(NO_FILTERS)} className={`px-2 py-2 text-sm text-[#3A2658] underline underline-offset-4 ${focusRing}`}>
            Clear filters
          </button>
        )}

        <div role="group" aria-label="View" className="flex overflow-hidden rounded-md border border-[#3A2658]">
          {(["board", "table"] as View[]).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`px-4 py-2 text-sm font-medium capitalize ${focusRing} ${view === v ? "bg-[#3A2658] text-white" : "bg-white text-[#3A2658]"}`}
            >
              {v}
            </button>
          ))}
        </div>

        {canAdd && (
          <div className="ml-auto flex gap-2">
            <Link href="/pipeline/add-several" className={`rounded-md border border-[#3A2658] px-4 py-2 text-sm font-medium text-[#3A2658] hover:bg-[#EFEBF5] ${focusRing}`}>
              + Add several ideas
            </Link>
            <Link href="/submit" className={`rounded-md bg-[#B62E5F] px-4 py-2 text-sm font-medium text-white hover:bg-[#9A2650] ${focusRing}`}>
              + New opportunity
            </Link>
          </div>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {shown.length} of {requests.length} requests shown
      </p>

      {requests.length === 0 ? (
        <p className="text-sm text-[#5E5E5E]">There are no requests yet.</p>
      ) : view === "board" ? (
        <div className="grid grid-cols-[repeat(6,minmax(13rem,1fr))] gap-3 overflow-x-auto pb-4">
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
              <tr key={r.ref} className="border-b border-[#D9D9D9]">
                <td className="py-2 pr-4">
                  <Link href={`/pipeline/${r.ref}`} className={`text-[#3A2658] underline underline-offset-4 ${focusRing}`}>{r.ref}</Link>
                </td>
                <td className="py-2 pr-4 font-medium">{r.title}</td>
                <td className="py-2 pr-4">{r.department}</td>
                <td className="py-2 pr-4">{r.owner ?? "No owner yet"}</td>
                <td className="py-2 pr-4">{r.stage}</td>
                <td className="py-2 pr-4">{daysSince(r.status_since, now)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
