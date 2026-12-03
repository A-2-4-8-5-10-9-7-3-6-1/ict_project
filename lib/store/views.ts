import { CLOSE_REASONS, type PipelineRequest } from "../pipeline.ts";
import type { Decision as RequesterDecision } from "../requests.ts";
import type { Assessment, Data, Decision, Opportunity, Stage } from "./types.js";

export function personName(data: Data, id: string | null | undefined): string | null {
  if (!id) return null;
  return data.people.find((p) => p.id === id)?.full_name ?? null;
}

export function decisionsFor(data: Data, ref: string): Decision[] {
  return data.decisions.filter((d) => d.ref === ref).sort((a, b) => a.decided_at.localeCompare(b.decided_at));
}

export function assessmentFor(data: Data, ref: string): Assessment | null {
  return data.assessments.find((a) => a.ref === ref) ?? null;
}

export function ownerOf(data: Data, o: Opportunity): string | null {
  if (o.stage === "In progress") return personName(data, o.engineer_id) ?? personName(data, o.assessor_id);
  if (o.stage === "Live") return personName(data, o.business_owner_id) ?? personName(data, o.engineer_id);
  return personName(data, o.assessor_id);
}

export function toPipelineRequest(data: Data, o: Opportunity): PipelineRequest {
  const latest = decisionsFor(data, o.ref).at(-1);
  return {
    ref: o.ref,
    title: o.title,
    department: o.department,
    owner: ownerOf(data, o),
    stage: o.stage,
    status_since: o.status_since,
    status_detail: o.status_detail,
    personal_data: o.personal_data,
    financial_data: o.financial_data,
    dpia_status: o.dpia_status,
    is_restricted: o.is_restricted,
    duplicate_of: o.duplicate_of,
    jira_key: o.jira_key ?? null,
    close_reason: o.stage === "Closed" && latest ? CLOSE_REASONS[latest.outcome] ?? null : null,
    escalated: assessmentFor(data, o.ref)?.escalated ?? false,
    fast_track: assessmentFor(data, o.ref)?.fast_track ?? false,
  };
}

export function visibleToTeam(data: Data, role: string, personId: string): Opportunity[] {
  return data.opportunities.filter((o) => role !== "engineer" || !o.is_restricted || o.engineer_id === personId);
}

export type MyRequest = Opportunity & { business_owner: string | null; decisions: RequesterDecision[] };

export function myRequests(data: Data, personId: string): MyRequest[] {
  return data.opportunities
    .filter((o) => o.requester_id === personId)
    .sort((a, b) => b.submitted_on.localeCompare(a.submitted_on) || b.ref.localeCompare(a.ref))
    .map((o) => toMyRequest(data, o));
}

export function toMyRequest(data: Data, o: Opportunity): MyRequest {
  return {
    ...o,
    business_owner: personName(data, o.business_owner_id),
    decisions: decisionsFor(data, o.ref).map((d) => ({
      outcome: d.outcome,
      reason_text: d.reason_text,
      revisit_on: d.revisit_on,
      decided_at: d.decided_at,
    })),
  };
}

export const STAGE_ORDER: Stage[] = ["Review", "In progress", "Live", "Paused", "Deferred", "Closed"];
