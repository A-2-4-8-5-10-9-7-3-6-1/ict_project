export type BenefitLine = {
  id: number;
  category: string;
  description: string;
  method: string;
  est_hours_per_year: number | null;
  actual_hours_per_year: number | null;
  est_gbp_per_year: number | null;
  actual_gbp_per_year: number | null;
  rating: string | null;
  actual_checked_on: string | null;
};

export type LiveSolution = {
  ref: string;
  title: string;
  department: string;
  live_since: string; 
  status_detail: string | null;
  business_owner: string | null;
  benefits: BenefitLine[];
};

export type Unit = "hours" | "pounds" | "words";

export function unitOf(category: string): Unit {
  if (category === "Efficiency") return "hours";
  if (category === "Financial") return "pounds";
  return "words";
}

export function needsCheck(b: BenefitLine): boolean {
  const unit = unitOf(b.category);
  if (unit === "hours") return b.actual_hours_per_year === null;
  if (unit === "pounds") return b.actual_gbp_per_year === null;
  return b.actual_checked_on === null;
}

export type Tab = "due" | "reviewed" | "all";

export function inTab(s: LiveSolution, tab: Tab): boolean {
  const due = s.benefits.length === 0 || s.benefits.some(needsCheck);
  return tab === "all" ? true : tab === "due" ? due : !due;
}

export function estimateText(b: BenefitLine): string {
  const unit = unitOf(b.category);
  if (unit === "hours") return b.est_hours_per_year === null ? "Not estimated" : `${Number(b.est_hours_per_year).toLocaleString("en-GB")} staff hours a year`;
  if (unit === "pounds") return b.est_gbp_per_year === null ? "Not estimated" : `£${Number(b.est_gbp_per_year).toLocaleString("en-GB")} a year`;
  return b.rating ? `${b.description} (${b.rating})` : b.description;
}

export function parseActual(text: string): { value: number | null; error: string | null } {
  const cleaned = text.replace(/[£,\s]/g, "").replace(/(hours?|h)$/i, "");
  if (cleaned === "") return { value: null, error: null };
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return { value: null, error: "Enter a number, for example 78, or leave it empty." };
  return { value: Math.round(n * 100) / 100, error: null };
}

export const OUTCOMES = ["Met", "Partly met", "Not met"] as const;

export function reviewNote(outcome: string, notes: string, today: string): string {
  return `Benefits review ${today}: ${outcome}${notes.trim() ? ` - ${notes.trim()}` : ""}`;
}
