"use client";

// The "Assessment and decision" screen for one request (e.g. AIF-014).
// This component loads everything the screen needs from Supabase and hands
// it to the smaller section components. When a section saves something it
// calls `reload`, so the whole screen shows the latest data from the database
// (for example the new stage set by the decision trigger).
//
// Access is controlled by row-level security in the database: if the user
// is not allowed to see the request, it simply does not come back.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { errorTextClass, greyTextClass } from "./styles";
import { EstimatedBenefits, RequestSummary } from "./request-details";
import { ScoringForm } from "./scoring-form";
import { DataChecks } from "./data-checks";
import { ScopeEditor } from "./scope-editor";
import { DecisionForm } from "./decision-form";
import { DecisionHistory } from "./decision-history";
import { ReadyChecklist } from "./ready-checklist";

// ---------- Shapes of the rows we read ----------

export type Opportunity = {
  ref: string;
  title: string;
  description: string;
  department: string;
  stage: string;
  status_detail: string | null;
  personal_data: boolean | null; // null = not answered yet
  financial_data: boolean | null;
  dpia_status: string;
  scope: string | null;
  how_often: string | null;
  people_involved: string | null;
  time_each_time: string | null;
  tools_used: string | null;
  jira_key: string | null;
  // Names joined from the people table (null when nobody is named yet)
  requester: { full_name: string } | null;
  business_owner: { full_name: string } | null;
  engineer: { full_name: string } | null;
};

export type Benefit = {
  category: string;
  description: string;
  est_hours_per_year: number | null;
  est_gbp_per_year: number | null;
  rating: string | null;
  method: string | null;
};

export type Assessment = {
  strategic_alignment: number;
  benefit_potential: number;
  complexity: number;
  resource_requirements: number;
  speed_to_value: number;
  strategic_note: string | null;
  benefit_note: string | null;
  complexity_note: string | null;
  resource_note: string | null;
  speed_note: string | null;
  total: number;
  assessed_at: string;
};

export type ReasonCode = { code: string; outcome: string };

export type Decision = {
  id: number;
  outcome: string;
  reason_code: string;
  reason_text: string;
  revisit_on: string | null;
  decided_at: string;
  decider: { full_name: string } | null; // joined from people
};

export type ReadyToBuild = {
  decision_accepted: boolean;
  scope_agreed: boolean;
  benefit_and_baseline: boolean;
  owner_and_tester_named: boolean;
  data_checks_done: boolean;
};

type ScreenData = {
  opportunity: Opportunity;
  benefits: Benefit[];
  latestAssessment: Assessment | null;
  reasonCodes: ReasonCode[];
  decisions: Decision[];
  ready: ReadyToBuild | null;
};

export function AssessmentScreen({ requestRef }: { requestRef: string }) {
  const [data, setData] = useState<ScreenData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Reads everything for this request. The six queries do not depend on each
  // other, so they run at the same time (Promise.all).
  const reload = useCallback(async () => {
    const supabase = createClient();

    const [opp, ben, assess, codes, decs, ready] = await Promise.all([
      // The request itself. "requester:people!requester_id(full_name)" joins
      // the people table through the requester_id column and names it
      // "requester". The column has to be named because opportunities has
      // several links to people; the business owner and engineer are
      // joined the same way.
      supabase
        .from("opportunities")
        .select(
          "ref, title, description, department, stage, status_detail, personal_data, financial_data, dpia_status, scope, how_often, people_involved, time_each_time, tools_used, jira_key, requester:people!requester_id(full_name), business_owner:people!business_owner_id(full_name), engineer:people!engineer_id(full_name)",
        )
        .eq("ref", requestRef)
        .maybeSingle(), // maybeSingle: no error if nothing is found
      supabase
        .from("benefits")
        .select("category, description, est_hours_per_year, est_gbp_per_year, rating, method")
        .eq("ref", requestRef)
        .order("category"),
      // The view keeps only the newest assessment for each request
      supabase
        .from("latest_assessments")
        .select("*")
        .eq("ref", requestRef)
        .maybeSingle(),
      supabase.from("reason_codes").select("code, outcome").order("code"),
      // Decision history, newest first, with the name of who decided
      supabase
        .from("decisions")
        .select(
          "id, outcome, reason_code, reason_text, revisit_on, decided_at, decider:people!decided_by(full_name)",
        )
        .eq("ref", requestRef)
        .order("decided_at", { ascending: false }),
      supabase
        .from("ready_to_build")
        .select("decision_accepted, scope_agreed, benefit_and_baseline, owner_and_tester_named, data_checks_done")
        .eq("ref", requestRef)
        .maybeSingle(),
    ]);

    // Stop at the first query that failed and show its message
    const failed = [opp, ben, assess, codes, decs, ready].find((r) => r.error);
    if (failed?.error) {
      setLoadError(`Could not load request ${requestRef}: ${failed.error.message}`);
    } else if (!opp.data) {
      // Either the ref does not exist or row-level security hides it
      setLoadError(`Request ${requestRef} was not found, or you do not have access to it.`);
    } else {
      setLoadError(null);
      setData({
        opportunity: opp.data as unknown as Opportunity,
        benefits: (ben.data ?? []) as Benefit[],
        latestAssessment: (assess.data ?? null) as Assessment | null,
        reasonCodes: (codes.data ?? []) as ReasonCode[],
        decisions: (decs.data ?? []) as unknown as Decision[],
        ready: (ready.data ?? null) as ReadyToBuild | null,
      });
    }
    setIsLoading(false);
  }, [requestRef]);

  // Load once when the screen opens (and again if the ref changes)
  useEffect(() => {
    reload();
  }, [reload]);

  // This loading line is the only part the server renders (everything else
  // appears after the data loads in the browser). Its class is written out
  // in full so the server and the browser always produce the same HTML.
  if (isLoading) return <p className="text-sm text-[#5E5E5E]">Loading request {requestRef}…</p>;

  if (loadError || !data) {
    return (
      <div className="flex flex-col gap-4">
        <p className={errorTextClass}>{loadError}</p>
        <Link href="/pipeline" className="text-sm text-[#3A2658] underline underline-offset-4">
          Back to the pipeline
        </Link>
      </div>
    );
  }

  const { opportunity } = data;

  // The sections follow the designer's frame. The extra parts (data checks,
  // scope, "Ready for the engineer?") sit just before and after the decision,
  // because they are what the DPM checks when deciding.
  return (
    <div className="flex w-full flex-col gap-6">
      {/* ---------- Header: "REVIEW · REF AIF-014", then the title ---------- */}
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium uppercase tracking-wide text-[#5E5E5E]">
          {opportunity.stage} · Ref {opportunity.ref}
        </p>
        <h1 className="text-3xl font-bold text-[#141414]">{opportunity.title}</h1>
        {opportunity.status_detail && (
          <p className={greyTextClass}>{opportunity.status_detail}</p>
        )}
      </div>

      {/* Each section is its own component in this folder */}
      <RequestSummary opportunity={opportunity} benefits={data.benefits} />
      <ScoringForm
        requestRef={requestRef}
        latestAssessment={data.latestAssessment}
        onSaved={reload}
      />
      <EstimatedBenefits benefits={data.benefits} />
      <DataChecks opportunity={opportunity} onSaved={reload} />
      <ScopeEditor requestRef={requestRef} savedScope={opportunity.scope} onSaved={reload} />
      <DecisionForm requestRef={requestRef} reasonCodes={data.reasonCodes} onSaved={reload} />
      <ReadyChecklist ready={data.ready} />
      <DecisionHistory decisions={data.decisions} />
    </div>
  );
}
