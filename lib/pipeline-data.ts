// Loads the pipeline board's data from Supabase (the opportunities table).
// Row-level security decides what comes back: the Digital Project Manager sees
// every request; engineers see all except restricted ones not assigned to them.

import { createClient } from "@/lib/supabase/server";
import { CLOSE_REASONS, STAGES, type PipelineRequest, type Stage } from "@/lib/pipeline";

export type AppRole = "requester" | "dpm" | "engineer" | "governance";

/** The board is for the Foundry team only (TC-35). */
export function canSeeBoard(role: AppRole | null): boolean {
  return role === "dpm" || role === "engineer";
}

/** The signed-in person's role from profiles.app_role (null = no profile yet). */
export async function getMyRole(): Promise<{ signedIn: boolean; role: AppRole | null }> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return { signedIn: false, role: null };
  const { data } = await supabase.from("profiles").select("app_role").eq("id", userId).maybeSingle();
  return { signedIn: true, role: (data?.app_role as AppRole) ?? null };
}

type Person = { full_name: string } | null;

type Row = {
  ref: string;
  title: string;
  department: string;
  stage: string;
  status_since: string;
  status_detail: string | null;
  personal_data: boolean | null;
  financial_data: boolean | null;
  dpia_status: string;
  is_restricted: boolean;
  duplicate_of: string | null;
  jira_key: string | null;
  assessor: Person;
  engineer: Person;
  business_owner: Person;
  decisions: { outcome: string; decided_at: string }[] | null;
};

/** Who has the next step: the engineer while it is being built, the business owner once Live, otherwise the assessor. */
function ownerFor(row: Row): string | null {
  if (row.stage === "In progress") return row.engineer?.full_name ?? row.assessor?.full_name ?? null;
  if (row.stage === "Live") return row.business_owner?.full_name ?? row.engineer?.full_name ?? null;
  return row.assessor?.full_name ?? null;
}

/** The latest decision's outcome, in words, for Closed requests. */
function closeReason(row: Row): string | null {
  if (row.stage !== "Closed" || !row.decisions?.length) return null;
  const latest = [...row.decisions].sort((a, b) => b.decided_at.localeCompare(a.decided_at))[0];
  return CLOSE_REASONS[latest.outcome] ?? null;
}

export async function getRequests(): Promise<{ requests: PipelineRequest[]; error: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("opportunities")
    .select(
      `ref, title, department, stage, status_since, status_detail,
       personal_data, financial_data, dpia_status, is_restricted, duplicate_of, jira_key,
       assessor:people!opportunities_assessor_id_fkey(full_name),
       engineer:people!opportunities_engineer_id_fkey(full_name),
       business_owner:people!opportunities_business_owner_id_fkey(full_name),
       decisions(outcome, decided_at)`,
    )
    .order("status_since", { ascending: true }); // longest in stage first

  if (error) return { requests: [], error: error.message };

  const requests = ((data ?? []) as unknown as Row[])
    .filter((row) => (STAGES as readonly string[]).includes(row.stage))
    .map((row) => ({
      ref: row.ref,
      title: row.title,
      department: row.department,
      owner: ownerFor(row),
      stage: row.stage as Stage,
      status_since: row.status_since,
      status_detail: row.status_detail,
      personal_data: row.personal_data,
      financial_data: row.financial_data,
      dpia_status: row.dpia_status,
      is_restricted: row.is_restricted,
      duplicate_of: row.duplicate_of,
      jira_key: row.jira_key,
      close_reason: closeReason(row),
    }));
  return { requests, error: null };
}
