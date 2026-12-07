// Data and number formatting for the benefits and governance dashboard
// (app/(governance)/governance/page.tsx).
//
// This file has NO Tailwind classes on purpose: Tailwind only makes CSS for
// classes it finds in app/ and components/ (tailwind.config.ts "content").
// The look of the page lives in components/governance/.
//
// All totals come from database functions (stage_summary(), benefits_summary()
// and so on). They run with row-level security: requesters get an error,
// governance only ever gets totals, never individual requests.

import { createClient } from "@/lib/supabase/server";
import { LIVE, type Stage } from "@/lib/stages";

// ---------- Who can see what ----------

// The four roles in profiles.app_role
export type AppRole = "requester" | "dpm" | "engineer" | "governance";

// Sections 1-7 (the summary): the Foundry team and governance
export function canSeeSummary(role: AppRole | null) {
  return role === "dpm" || role === "engineer" || role === "governance";
}

// Sections 8-9 (individual requests): the Foundry team only
export function canSeeRequests(role: AppRole | null) {
  return role === "dpm" || role === "engineer";
}

// The name shown in the top bar for each role
export const ROLE_NAMES: Record<AppRole, string> = {
  requester: "Requester",
  dpm: "Digital Project Manager",
  engineer: "AI Foundry Engineer",
  governance: "Governance · read only",
};

// ---------- Shapes of the rows the database returns ----------

export type StageRow = { stage: string; sort_order: number; ideas: number };

export type BenefitRow = {
  category: string;
  unit: string; // 'hours', 'pounds' or 'words'
  open_ideas: number;
  est_hours_per_year: number;
  actual_hours_per_year: number;
  est_gbp_per_year: number;
  actual_gbp_per_year: number;
};

export type WordsBenefitRow = {
  category: string; // Service, Risk reduction, Data, Strategic
  open_ideas: number;
  rated_high: number;
  rated_medium: number;
  rated_low: number;
};

export type AreaRow = {
  department: string;
  open_ideas: number;
  live_ideas: number;
  est_hours_per_year: number;
  actual_hours_per_year: number;
  est_gbp_per_year: number;
  actual_gbp_per_year: number;
};

export type WaitingRow = {
  stage: string; // Review or Paused
  waiting: number;
  longest_wait_days: number;
  stuck: number;
};

export type WaitingItem = {
  ref: string;
  title: string;
  department: string;
  stage: string;
  status_detail: string | null;
  days_waiting: number;
  is_stuck: boolean;
};

export type DeliveredItem = { ref: string; title: string; department: string };

// Everything sections 1-7 need
export type Summary = {
  stages: StageRow[];
  benefits: BenefitRow[];
  wordsBenefits: WordsBenefitRow[];
  areas: AreaRow[];
  waiting: WaitingRow[];
};

// ---------- Loading ----------

// The signed-in person's role, read from their own row in profiles.
// Returns null when nobody is signed in or there is no profile yet.
export async function getMyRole(): Promise<{ signedIn: boolean; role: AppRole | null }> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return { signedIn: false, role: null };

  const { data } = await supabase
    .from("profiles")
    .select("app_role")
    .eq("id", userId)
    .maybeSingle();
  return { signedIn: true, role: (data?.app_role as AppRole) ?? null };
}

// Loads the five summaries at the same time. If any of them fails,
// the error message is returned instead, so the page can show it.
export async function getSummary(): Promise<{ summary: Summary | null; error: string | null }> {
  const supabase = await createClient();
  const [stages, benefits, wordsBenefits, areas, waiting] = await Promise.all([
    supabase.rpc("stage_summary"),
    supabase.rpc("benefits_summary"),
    supabase.rpc("words_benefits_summary"),
    supabase.rpc("area_summary"),
    supabase.rpc("waiting_summary"),
  ]);

  const failed = [stages, benefits, wordsBenefits, areas, waiting].find((r) => r.error);
  if (failed?.error) return { summary: null, error: failed.error.message };

  return {
    summary: {
      stages: stages.data ?? [],
      benefits: benefits.data ?? [],
      wordsBenefits: wordsBenefits.data ?? [],
      areas: areas.data ?? [],
      waiting: waiting.data ?? [],
    },
    error: null,
  };
}

// Sections 8-9: individual requests. Only called for the DPM and engineers.
// Row-level security still applies, so engineers do not see restricted
// requests that are not assigned to them.
export async function getTeamLists(): Promise<{
  waitingItems: WaitingItem[];
  delivered: DeliveredItem[];
  error: string | null;
}> {
  const supabase = await createClient();
  const [waitingItems, delivered] = await Promise.all([
    supabase
      .from("waiting_items")
      .select("ref, title, department, stage, status_detail, days_waiting, is_stuck")
      .order("days_waiting", { ascending: false }), // longest wait first
    supabase
      .from("opportunities")
      .select("ref, title, department")
      .eq("stage", LIVE)
      .order("ref"),
  ]);

  return {
    waitingItems: waitingItems.data ?? [],
    delivered: delivered.data ?? [],
    error: waitingItems.error?.message ?? delivered.error?.message ?? null,
  };
}

// ---------- Adding up (never estimated + actual) ----------

// Adds one column across rows, e.g. total(benefits, "est_hours_per_year").
// Each call adds ONE column only, so estimated and actual are never mixed.
export function total<T>(rows: T[], column: keyof T): number {
  return rows.reduce((sum, row) => sum + Number(row[column] ?? 0), 0);
}

// The number of ideas at one stage (0 if the stage is missing)
export function ideasAt(stages: StageRow[], stage: Stage): number {
  return Number(stages.find((s) => s.stage === stage)?.ideas ?? 0);
}

// Bar length as a percentage of the biggest value on the same scale
export function barPercent(value: number, max: number): number {
  return max > 0 ? Math.round((value / max) * 100) : 0;
}

// ---------- Number formats ----------

// 940 -> "940 hours a year", 1 -> "1 hour a year"
export function formatHours(hours: number): string {
  const n = Math.round(Number(hours));
  return `${n.toLocaleString("en-GB")} ${n === 1 ? "hour" : "hours"} a year`;
}

// 15500 -> "£15,500"
export function formatPounds(pounds: number): string {
  return `£${Math.round(Number(pounds)).toLocaleString("en-GB")}`;
}

// 1 -> "1 day", 40 -> "40 days"
export function formatDays(days: number): string {
  const n = Number(days);
  return `${n} ${n === 1 ? "day" : "days"}`;
}

// Today's date in the UK, e.g. "7 Dec 2026" (the team's date style)
export function formatToday(now: Date): string {
  return now.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/London",
  });
}
