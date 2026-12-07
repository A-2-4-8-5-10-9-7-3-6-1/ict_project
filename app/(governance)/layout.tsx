// Layout for the (governance) route group. The brackets do not appear in the
// address, so the page inside is simply /governance.
//
// It checks the signed-in person's role (profiles.app_role) before showing
// anything, as the team build rules ask: logging in is not enough on its own.
//   governance, dpm, engineer -> the page
//   anyone else               -> "This page is for the Foundry team and governance."
// The database checks the same thing again (row-level security), so the
// summaries cannot be read by anyone else even without this layout.

import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageFrame } from "@/components/governance/page-frame";
import { canSeeSummary, getMyRole } from "@/lib/governance";

// This app uses cacheComponents: reading the signed-in user is live data,
// so it happens inside <Suspense> (no "force-dynamic").
export default function GovernanceLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <PageFrame role={null}>
          <p className="text-sm text-lsbu-hint">Loading…</p>
        </PageFrame>
      }
    >
      <RoleCheck>{children}</RoleCheck>
    </Suspense>
  );
}

async function RoleCheck({ children }: { children: React.ReactNode }) {
  const { signedIn, role } = await getMyRole();

  // Not logged in: proxy.ts normally catches this first
  if (!signedIn) redirect("/auth/login");

  // Requesters, and anyone with no profile yet, get a message and no data
  if (!canSeeSummary(role)) {
    return (
      <PageFrame role={role}>
        <p className="text-base">This page is for the Foundry team and governance.</p>
      </PageFrame>
    );
  }

  return <PageFrame role={role}>{children}</PageFrame>;
}
