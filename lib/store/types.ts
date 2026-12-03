export type Role = "requester" | "dpm" | "triage" | "engineer" | "governance";
export type Stage = "Review" | "In progress" | "Live" | "Paused" | "Deferred" | "Closed";
export type Outcome =
  | "accepted"
  | "needs_information"
  | "deferred"
  | "declined"
  | "duplicate"
  | "redirected"
  | "no_build_required";

export type Person = { id: string; full_name: string; department: string | null; job_role: string | null };

export type Opportunity = {
  ref: string;
  title: string;
  description: string;
  department: string;
  source: "Form" | "Hackathon";
  source_note: string | null;
  requester_id: string;
  stage: Stage;
  status_detail: string | null;
  status_since: string; 
  submitted_on: string;
  how_often?: string | null;
  people_involved?: string | null;
  time_each_time?: string | null;
  tools_used?: string | null;
  deadline_note?: string | null;
  personal_data: boolean | null; 
  financial_data: boolean | null;
  dpia_status: "Not needed" | "Required" | "In progress" | "Done";
  is_restricted: boolean;
  assessor_id: string | null;
  engineer_id: string | null;
  business_owner_id: string | null;
  business_owner_tested: boolean;
  duplicate_of: string | null;
  jira_key?: string | null;
};

export type Decision = {
  id: number;
  ref: string;
  outcome: Outcome;
  reason_code: string;
  reason_text: string; 
  revisit_on: string | null; 
  decided_by: string; 
  decided_at: string;
  panel?: string[]; 
};

export type Benefit = {
  id: number;
  ref: string;
  category: string;
  description: string;
  method: string;
  est_hours_per_year: number | null;
  actual_hours_per_year: number | null;
  est_gbp_per_year: number | null;
  actual_gbp_per_year: number | null;
  rating: "Low" | "Medium" | "High" | null;
  actual_checked_on: string | null;
};

export type Scores = {
  strategic_alignment: number | null;
  benefit_potential: number | null;
  complexity: number | null;
  resource_requirements: number | null;
  speed_to_value: number | null;
};

export type Assessment = {
  ref: string;
  scores: Scores;
  notes: Partial<Record<keyof Scores, string>>;
  feasibility: string; 
  recommendation: { outcome: Outcome; reason_text: string } | null;
  fast_track: boolean;
  assessed_by: string;
  assessed_at: string;
  sent_to_panel: boolean; 
  escalated: boolean; 
};

export type Data = {
  version: 1;
  people: Person[];
  roles: Record<string, Role>; 
  stages: { name: Stage; sort_order: number; description: string }[];
  benefitCategories: { name: string; unit: "hours" | "pounds" | "words"; sort_order: number }[];
  reasonCodes: { code: string; outcome: Outcome }[];
  opportunities: Opportunity[];
  decisions: Decision[];
  benefits: Benefit[];
  assessments: Assessment[];
  settings: { remindDays: number };
};
