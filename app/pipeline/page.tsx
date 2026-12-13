// Route: /pipeline (wireframe 03) - the Foundry team's pipeline board.
// Login: proxy.ts sends anyone who is not logged in to /auth/login.
// Role: only the Digital Project Manager and engineers see the board (TC-35).
// The database checks the same thing again with row-level security.

import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { PipelineBoard } from "@/components/pipeline/pipeline-board";
import { canSeeBoard, getMyRole, getRequests } from "@/lib/pipeline-data";

// This app uses cacheComponents, so live data is loaded inside a Suspense
// boundary, and connection() marks it as per-request before reading the time.
async function BoardWithData() {
  await connection();
  const { signedIn, role } = await getMyRole();
  if (!signedIn) redirect("/auth/login");
  if (!canSeeBoard(role)) {
    return (
      <p role="status" className="text-base">
        This page is for the AI Foundry team. To follow your own requests, go to{" "}
        <a href="/my-requests" className="text-[#3A2658] underline underline-offset-4">My requests</a>.
      </p>
    );
  }

  const now = Date.now();
  const { requests, error } = await getRequests();
  if (error) {
    return (
      <p role="alert" className="text-sm text-[#A30C05]">
        Could not load the requests: {error}
      </p>
    );
  }
  return <PipelineBoard requests={requests} now={now} canAdd={role === "dpm"} />;
}

export default function PipelinePage() {
  return (
    <main className="min-h-screen bg-white px-6 py-8 text-[#141414]">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-6">
        <header>
          <p className="text-sm font-medium text-[#B62E5F]">AI Foundry</p>
          <h1 className="text-3xl font-bold text-[#141414]">Opportunity pipeline</h1>
        </header>
        <Suspense fallback={<p className="text-sm text-[#5E5E5E]">Loading requests…</p>}>
          <BoardWithData />
        </Suspense>
      </div>
    </main>
  );
}
