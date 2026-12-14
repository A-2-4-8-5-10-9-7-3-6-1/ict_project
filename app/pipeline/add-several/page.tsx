"use client";

import Link from "next/link";
import { RolePage } from "@/components/store/app-frame";
import { useStore } from "@/components/store/store-provider";
import { BulkForm } from "@/components/bulk/bulk-form";

const NOT_BUSINESS_TEAMS = ["LSBU Digital", "Finance and Infrastructure Panel"];

export default function AddSeveralPage() {
  const { data } = useStore();
  const teams = [...new Set(data.people.map((p) => p.department).filter((d): d is string => !!d && !NOT_BUSINESS_TEAMS.includes(d)))].sort();
  return (
    <RolePage roles={["dpm"]} active="/pipeline" message="Adding several ideas at once is for the Digital Project Manager.">
      {() => (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
          <Link href="/pipeline" className="text-sm text-[#B62E5F] underline underline-offset-4">← Back to the pipeline</Link>
          <header className="flex flex-col gap-2">
            <h1 className="text-3xl font-bold">Add several ideas</h1>
            <p className="text-[#4A4A4A]">Each idea becomes its own request in Review, tagged with the event, and is assessed like any other.</p>
          </header>
          <BulkForm teams={teams} people={data.people} />
        </div>
      )}
    </RolePage>
  );
}
