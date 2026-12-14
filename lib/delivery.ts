export type DeliveryItem = {
  ref: string;
  title: string;
  department: string;
  stage: string;
  status_since: string;
  status_detail: string | null;
  jira_key: string | null;
  dpia_status: string;
  personal_data: boolean | null;
  business_owner_id: string | null;
  business_owner: string | null;
  business_owner_tested: boolean;
  engineer: string | null;
  benefits_count: number;
  decisions: { outcome: string; reason_text: string; decided_at: string; decided_by: string | null }[];
};

export type Check = { label: string; done: boolean; detail: string };

export function goLiveChecks(item: DeliveryItem): Check[] {
  const dataDone = item.dpia_status === "Not needed" || item.dpia_status === "Done";
  return [
    {
      label: "Business owner named",
      done: !!item.business_owner_id,
      detail: item.business_owner ?? "Someone in the business area must agree to own it before it goes live.",
    },
    {
      label: "Owner testing passed",
      done: item.business_owner_tested,
      detail: item.business_owner_tested ? "The business owner has tested it." : "The business owner has not tested it yet.",
    },
    {
      label: "Data protection checks done",
      done: dataDone,
      detail: dataDone
        ? item.dpia_status === "Done" ? "DPIA done." : "Not needed: no personal data."
        : `Data protection impact assessment: ${item.dpia_status.toLowerCase()}.`,
    },
    {
      label: "Benefit estimated, so it can be checked after go-live",
      done: item.benefits_count > 0,
      detail: item.benefits_count > 0 ? `${item.benefits_count} benefit${item.benefits_count === 1 ? "" : "s"} recorded.` : "No benefit recorded at triage.",
    },
  ];
}

export function readyForLive(item: DeliveryItem): boolean {
  return goLiveChecks(item).every((c) => c.done);
}

export function deliveryStep(item: DeliveryItem): number {
  if (item.stage === "Live") return 4;
  if (item.business_owner_tested) return 3;
  if (item.status_detail?.toLowerCase().includes("testing")) return 2;
  return 1;
}

export const DELIVERY_STEPS = ["Approved", "Building", "Owner testing", "Go-live check", "Live"];

export const REMIND_DAYS = 14;

export function daysSince(isoDate: string, now: number): number {
  return Math.max(0, Math.floor((now - new Date(isoDate).getTime()) / 86_400_000));
}

export function formatDate(value: string | null): string {
  if (!value) return "–";
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });
}
