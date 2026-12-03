import type { Assessment, Data, Role } from "./types.js";

const ROLE_BY_NAME: Record<string, Role> = {
  "Lucas Valadares": "triage",
  "Khadar Elmi": "dpm",
  "Tariq Al-Rashidi": "engineer",
  "Wanjiru Kamau": "governance",
};

export function fromSeed(seed: unknown): Data {
  const base = JSON.parse(JSON.stringify(seed)) as Omit<Data, "version" | "roles" | "assessments" | "settings">;
  const roles: Record<string, Role> = {};
  for (const p of base.people) roles[p.id] = ROLE_BY_NAME[p.full_name] ?? "requester";
  const dpm = base.people.find((p) => p.full_name === "Khadar Elmi")!.id;

  const assessments: Assessment[] = [
    {
      ref: "AIF-011",
      scores: { strategic_alignment: 4, benefit_potential: 5, complexity: 3, resource_requirements: 4, speed_to_value: 4 },
      notes: { benefit_potential: "Hundreds of call-backs every Clearing", complexity: "Shared list plus reminders" },
      feasibility: "Feasible in 2 to 3 weeks with a shared list and a flow.",
      recommendation: { outcome: "accepted", reason_text: "Approve: one shared list stops students being called twice or not at all." },
      fast_track: false,
      assessed_by: dpm,
      assessed_at: "2026-12-07T10:00:00Z",
      sent_to_panel: true,
      escalated: false,
    },
    {
      ref: "AIF-014",
      scores: { strategic_alignment: 3, benefit_potential: 3, complexity: 4, resource_requirements: 4, speed_to_value: 3 },
      notes: {},
      feasibility: "Small change; could be done in days.",
      recommendation: { outcome: "deferred", reason_text: "Defer: worth doing, but other requests save more time first." },
      fast_track: true,
      assessed_by: dpm,
      assessed_at: "2026-12-09T10:00:00Z",
      sent_to_panel: true,
      escalated: false,
    },
  ];

  return { version: 1, ...base, roles, assessments, settings: { remindDays: 14 } } as Data;
}
