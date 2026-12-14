import type { DeliveryItem } from "../delivery.ts";
import type { Data, Opportunity } from "./types.js";
import { decisionsFor, personName } from "./views.js";

export function toDeliveryItem(data: Data, o: Opportunity): DeliveryItem {
  return {
    ref: o.ref,
    title: o.title,
    department: o.department,
    stage: o.stage,
    status_since: o.status_since,
    status_detail: o.status_detail,
    jira_key: o.jira_key ?? null,
    dpia_status: o.dpia_status,
    personal_data: o.personal_data,
    business_owner_id: o.business_owner_id,
    business_owner: personName(data, o.business_owner_id),
    business_owner_tested: o.business_owner_tested,
    engineer: personName(data, o.engineer_id),
    benefits_count: data.benefits.filter((b) => b.ref === o.ref).length,
    decisions: decisionsFor(data, o.ref).map((d) => ({
      outcome: d.outcome,
      reason_text: d.reason_text,
      decided_at: d.decided_at,
      decided_by: d.panel?.length ? `the triage panel (${d.panel.join(", ")})` : personName(data, d.decided_by),
    })),
  };
}
