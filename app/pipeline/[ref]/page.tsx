// Route: /pipeline/AIF-014
// The folder name [ref] makes the last part of the URL available as params.ref.
// It is a normal page that sits under the pipeline board (/pipeline).
// Login: proxy.ts runs on every page and sends anyone who is not logged in
// to /auth/login (only "/" and /auth pages are open), so this page needs login.

import { Suspense } from "react";
import Link from "next/link";
import { AssessmentScreen } from "@/components/assessment/assessment-screen";

// In this Next.js version params is a Promise. Reading it must happen inside
// a <Suspense> boundary (the same pattern as app/protected/page.tsx).
async function ScreenForRef({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  // "aif-014" in the URL still finds AIF-014
  return <AssessmentScreen requestRef={decodeURIComponent(ref).toUpperCase()} />;
}

// The page frame matches the pipeline board page (app/pipeline/page.tsx):
// a full-width <main> with the "AI Foundry" header.
export default function AssessmentPage({
  params,
}: {
  params: Promise<{ ref: string }>;
}) {
  return (
    <main className="min-h-screen bg-white px-6 py-8 text-[#141414]">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <header className="flex flex-col gap-2">
          <p className="text-sm font-medium text-[#B62E5F]">AI Foundry</p>
          <Link href="/pipeline" className="text-sm text-[#3A2658] underline underline-offset-4">
            ← Back to the pipeline
          </Link>
        </header>
        <Suspense fallback={<p className="text-sm text-[#5E5E5E]">Loading…</p>}>
          <ScreenForRef params={params} />
        </Suspense>
      </div>
    </main>
  );
}
