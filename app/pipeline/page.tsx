import { Suspense } from "react";
import { connection } from "next/server";
import { PipelineBoard } from "@/components/pipeline/pipeline-board";
import { getRequests } from "@/lib/pipeline-data";

// This app uses cacheComponents, so live data is loaded inside a Suspense
// boundary, and connection() marks it as per-request before reading the time.
async function BoardWithData() {
  await connection();
  const now = Date.now();
  const { requests, usingSample } = await getRequests(now);

  return (
    <>
      {usingSample && (
        <p role="status" className="rounded-md border border-[#B8860B] bg-[#FCEFCB] px-4 py-2 text-sm">
          Showing sample data: the Supabase &quot;requests&quot; table isn&apos;t set up yet.
        </p>
      )}
      <PipelineBoard requests={requests} now={now} />
    </>
  );
}

export default function PipelinePage() {
  return (
    <main className="min-h-screen bg-white px-6 py-8 text-[#141414]">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-6">
        <header>
          <p className="text-sm font-medium text-[#B62E5F]">AI Foundry</p>
          <h1 className="text-3xl font-bold text-[#3A2658]">Opportunity pipeline</h1>
        </header>
        <Suspense fallback={<p className="text-sm text-[#5E5E5E]">Loading requests…</p>}>
          <BoardWithData />
        </Suspense>
      </div>
    </main>
  );
}
