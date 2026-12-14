import { daysSince } from "../pipeline.ts";
import type { Data, Stage } from "./types.js";

export type Summary = {
  byStage: Record<Stage, number>;
  live: number;
  inPipeline: number; 
  stuck: number;
  hours: { estimated: number; actual: number };
  pounds: { estimated: number; actual: number };
  words: { category: string; count: number }[];
  byArea: { department: string; open: number; live: number; actualHours: number; actualPounds: number }[];
};

export function summarise(data: Data, now: number): Summary {
  const byStage = { Review: 0, "In progress": 0, Live: 0, Paused: 0, Deferred: 0, Closed: 0 } as Record<Stage, number>;
  for (const o of data.opportunities) byStage[o.stage]++;
  const openRefs = new Set(data.opportunities.filter((o) => o.stage !== "Closed" && o.stage !== "Deferred").map((o) => o.ref));
  const counted = data.benefits.filter((b) => openRefs.has(b.ref));
  const sum = (key: "est_hours_per_year" | "actual_hours_per_year" | "est_gbp_per_year" | "actual_gbp_per_year", refs = counted) =>
    refs.reduce((t, b) => t + Number(b[key] ?? 0), 0);

  const areas = [...new Set(data.opportunities.map((o) => o.department))].sort();
  const byArea = areas
    .map((department) => {
      const mine = data.opportunities.filter((o) => o.department === department);
      const refs = new Set(mine.map((o) => o.ref));
      const benefits = counted.filter((b) => refs.has(b.ref));
      return {
        department,
        open: mine.filter((o) => openRefs.has(o.ref)).length,
        live: mine.filter((o) => o.stage === "Live").length,
        actualHours: sum("actual_hours_per_year", benefits),
        actualPounds: sum("actual_gbp_per_year", benefits),
      };
    })
    .filter((a) => a.open > 0)
    .sort((a, b) => b.actualHours - a.actualHours || b.open - a.open);

  return {
    byStage,
    live: byStage.Live,
    inPipeline: byStage.Review + byStage["In progress"] + byStage.Paused,
    stuck: data.opportunities.filter((o) => ["Review", "In progress", "Paused"].includes(o.stage) && daysSince(o.status_since, now) > data.settings.remindDays).length,
    hours: { estimated: sum("est_hours_per_year"), actual: sum("actual_hours_per_year") },
    pounds: { estimated: sum("est_gbp_per_year"), actual: sum("actual_gbp_per_year") },
    words: ["Service", "Risk reduction", "Data", "Strategic"].map((category) => ({ category, count: counted.filter((b) => b.category === category).length })),
    byArea,
  };
}
