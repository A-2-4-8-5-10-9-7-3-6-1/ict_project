"use client";

import { RolePage } from "@/components/store/app-frame";
import { useStore } from "@/components/store/store-provider";
import { PipelineBoard } from "@/components/pipeline/pipeline-board";
import { toPipelineRequest, visibleToTeam } from "@/lib/store/views";

export default function PipelinePage() {
  const { data } = useStore();
  return (
    <RolePage roles={["dpm", "triage", "engineer"]} active="/pipeline"
      message="This page is for the AI Foundry team. To follow your own requests, go to My requests.">
      {(me) => {
        const requests = visibleToTeam(data, me.role, me.person.id)
          .map((o) => toPipelineRequest(data, o))
          .sort((a, b) => a.status_since.localeCompare(b.status_since));
        return (
          <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-6">
            <h1 className="text-3xl font-bold">Opportunity pipeline</h1>
            <PipelineBoard requests={requests} now={Date.now()} canAdd={me.role === "dpm"} />
          </div>
        );
      }}
    </RolePage>
  );
}
