// Route: /protected/requests/AIF-014
// The folder name [ref] makes the last part of the URL available as params.ref.
// It sits under /protected, so the proxy (proxy.ts) sends anyone who is not
// logged in to the login page first.

import { Suspense } from "react";
import { AssessmentScreen } from "@/components/assessment/assessment-screen";

// In this Next.js version params is a Promise. Reading it must happen inside
// a <Suspense> boundary (the same pattern as app/protected/page.tsx).
async function ScreenForRef({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  // "aif-014" in the URL still finds AIF-014
  return <AssessmentScreen requestRef={decodeURIComponent(ref).toUpperCase()} />;
}

export default function AssessmentPage({
  params,
}: {
  params: Promise<{ ref: string }>;
}) {
  return (
    <div className="flex-1 w-full flex flex-col">
      <Suspense fallback={<p>Loading…</p>}>
        <ScreenForRef params={params} />
      </Suspense>
    </div>
  );
}
