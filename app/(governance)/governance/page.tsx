// Route: /governance (wireframe 05)
// The benefits and governance dashboard: one page, built from live data.
//
// app/(governance)/layout.tsx has already checked the role and drawn the
// top bar, so this page only loads and shows the numbers:
//   DPM and engineers - sections 1-7 (summary) + 8-9 (lists of requests)
//   governance        - sections 1-7 only (totals, never individual requests)

import { Suspense } from "react";
import { connection } from "next/server";
import { GovernanceSummary } from "@/components/governance/summary";
import { TeamLists } from "@/components/governance/team-lists";
import { errorTextClass, hintTextClass } from "@/components/governance/styles";
import {
  canSeeRequests,
  canSeeSummary,
  formatToday,
  getMyRole,
  getSummary,
  getTeamLists,
} from "@/lib/governance";

// This app uses cacheComponents, so the live data is loaded in a component
// inside <Suspense> (never "force-dynamic").
export default function GovernancePage() {
  return (
    <Suspense fallback={<p className={hintTextClass}>Loading the summary…</p>}>
      <LiveDashboard />
    </Suspense>
  );
}

async function LiveDashboard() {
  // Marks this as "per request" before reading the time, so the date is today's
  await connection();
  const today = formatToday(new Date());

  // The layout already turned away everyone else; checked again here so
  // this component never loads data for the wrong person on its own.
  const { role } = await getMyRole();
  if (!canSeeSummary(role)) return null;

  // Totals for everyone allowed here; the lists only for the DPM and engineers
  const { summary, error } = await getSummary();
  const lists = canSeeRequests(role) ? await getTeamLists() : null;

  return (
    <>
      {error || !summary ? (
        <p role="alert" className={errorTextClass}>Could not load the summary: {error}</p>
      ) : (
        <GovernanceSummary summary={summary} today={today} />
      )}
      {lists && <TeamLists {...lists} />}
    </>
  );
}
