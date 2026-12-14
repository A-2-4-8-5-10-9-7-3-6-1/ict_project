"use client";

import Link from "next/link";
import { RolePage } from "@/components/store/app-frame";
import { useStore } from "@/components/store/store-provider";
import { daysSince } from "@/lib/pipeline";
import { summarise } from "@/lib/store/summary";
import { STAGE_ORDER } from "@/lib/store/views";

const card = "rounded-md border border-[#8A8A8A] p-5";
const hours = (n: number) => `${Math.round(n).toLocaleString("en-GB")} ${Math.round(n) === 1 ? "hour" : "hours"}`;
const pounds = (n: number) => `£${Math.round(n).toLocaleString("en-GB")}`;

function Bar({ value, max, colour, dashed = false }: { value: number; max: number; colour: string; dashed?: boolean }) {
  const pct = max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0;
  return (
    <span aria-hidden="true" className="block h-5 w-full">
      <span className={`block h-5 rounded-sm ${dashed ? "border-2 border-dashed border-[#3A2658]" : ""}`} style={{ width: `${pct}%`, background: dashed ? "transparent" : colour }} />
    </span>
  );
}

export default function GovernancePage() {
  const { data } = useStore();
  return (
    <RolePage roles={["governance", "dpm", "triage", "engineer"]} active="/governance" message="This page is for the Foundry team and governance.">
      {(me) => {
        const now = Date.now();
        const s = summarise(data, now);
        const maxStage = Math.max(1, ...Object.values(s.byStage));
        const waiting = me.role === "governance" ? [] : data.opportunities
          .filter((o) => ["Review", "In progress", "Paused"].includes(o.stage) && daysSince(o.status_since, now) > data.settings.remindDays)
          .sort((a, b) => a.status_since.localeCompare(b.status_since));
        const tiles = [
          { label: "Staff time saved", big: `${hours(s.hours.actual)}`, unit: "a year, actual", sub: `Estimated: ${hours(s.hours.estimated)} a year`, highlight: true },
          { label: "Financial benefit", big: pounds(s.pounds.actual), unit: "actual", sub: `Estimated: ${pounds(s.pounds.estimated)}` },
          { label: "Live", big: String(s.live), unit: "solutions live", sub: "Benefits checked after go-live" },
          { label: "In the pipeline", big: String(s.inPipeline), unit: "opportunities", sub: `${s.stuck} stuck or waiting over ${data.settings.remindDays} days`, alert: s.stuck > 0 },
        ];
        return (
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
            <header className="flex flex-col gap-2">
              <h1 className="text-3xl font-bold">Pipeline and benefits summary</h1>
              <p className="text-[#4A4A4A]">Built from the current data on {new Date(now).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}.</p>
            </header>

            <dl className="grid gap-4 md:grid-cols-4">
              {tiles.map((t) => (
                <div key={t.label} className={`${card} ${t.highlight ? "border-2 border-[#3A2658] border-t-[6px] border-t-[#F3C148]" : ""}`}>
                  <dt className="font-semibold">{t.label}</dt>
                  <dd className="mt-2"><span className="text-3xl font-bold">{t.big}</span> <span className="text-sm text-[#4A4A4A]">{t.unit}</span></dd>
                  <dd className={`mt-3 text-sm ${t.alert ? "font-semibold text-[#A30C05]" : "text-[#4A4A4A]"}`}>{t.sub}</dd>
                </div>
              ))}
            </dl>

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-labelledby="stages-heading" className={card}>
                <h2 id="stages-heading" className="text-xl font-bold">Where opportunities are</h2>
                <p className="text-sm text-[#4A4A4A]">Number at each stage</p>
                <table className="mt-4 w-full text-sm">
                  <caption className="sr-only">Opportunities at each stage</caption>
                  <tbody>
                    {STAGE_ORDER.map((stage) => (
                      <tr key={stage}>
                        <th scope="row" className="w-28 py-2 text-left font-normal">{stage}</th>
                        <td className="py-2"><Bar value={s.byStage[stage]} max={maxStage} colour={["Paused", "Deferred", "Closed"].includes(stage) ? "#A79BBE" : "#3A2658"} /></td>
                        <td className="w-10 py-2 pl-2 text-right font-semibold">{s.byStage[stage]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <section aria-labelledby="benefits-heading" className={card}>
                <h2 id="benefits-heading" className="text-xl font-bold">Benefits</h2>
                <p className="text-sm text-[#4A4A4A]">Estimated and actual, side by side. Never added together.</p>
                <table className="mt-4 w-full text-sm">
                  <caption className="sr-only">Estimated and actual benefits</caption>
                  <thead><tr className="text-left text-[#4A4A4A]"><th scope="col" className="w-36 font-normal"></th><th scope="col" className="font-normal">Estimated</th><th scope="col" className="font-normal">Actual</th></tr></thead>
                  <tbody>
                    <tr><th scope="row" className="py-2 text-left">Staff time saved</th><td className="py-2">{hours(s.hours.estimated)} a year</td><td className="py-2 font-semibold">{hours(s.hours.actual)} a year</td></tr>
                    <tr><th scope="row" className="py-2 text-left">Financial benefit</th><td className="py-2">{pounds(s.pounds.estimated)}</td><td className="py-2 font-semibold">{pounds(s.pounds.actual)}</td></tr>
                  </tbody>
                </table>
                <div className="mt-2 grid grid-cols-2 gap-4 text-xs text-[#4A4A4A]">
                  <div>Hours: <Bar value={s.hours.estimated} max={s.hours.estimated} colour="#3A2658" dashed /><Bar value={s.hours.actual} max={s.hours.estimated} colour="#B62E5F" /></div>
                  <div>Pounds: <Bar value={s.pounds.estimated} max={s.pounds.estimated} colour="#3A2658" dashed /><Bar value={s.pounds.actual} max={s.pounds.estimated} colour="#B62E5F" /></div>
                </div>
                <h3 className="mt-5 font-semibold">Recorded in words</h3>
                <ul className="mt-2 flex flex-col gap-1 text-sm">
                  {s.words.map((w) => <li key={w.category} className="flex justify-between"><span>{w.category}</span><span className="font-semibold">{w.count} {w.count === 1 ? "benefit" : "benefits"} recorded</span></li>)}
                </ul>
              </section>
            </div>

            <section aria-labelledby="area-heading" className="flex flex-col gap-3">
              <h2 id="area-heading" className="text-xl font-bold">By business area</h2>
              <table className="w-full border-collapse text-sm">
                <caption className="sr-only">Opportunities and actual benefits by business area</caption>
                <thead className="bg-[#F4F4F4] text-left">
                  <tr><th scope="col" className="p-3">Business area</th><th scope="col" className="p-3">Opportunities</th><th scope="col" className="p-3">Live</th><th scope="col" className="p-3">Staff time saved (actual)</th><th scope="col" className="p-3">Financial benefit (actual)</th></tr>
                </thead>
                <tbody>
                  {s.byArea.map((a) => (
                    <tr key={a.department} className="border-t border-[#C4C4C4]">
                      <th scope="row" className="p-3 text-left font-normal">{a.department}</th><td className="p-3">{a.open}</td><td className="p-3">{a.live}</td><td className="p-3">{hours(a.actualHours)} a year</td><td className="p-3">{pounds(a.actualPounds)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {me.role === "governance" ? (
              <p className="rounded-md bg-[#F4F4F4] p-4 text-sm">Summary only: individual requests are not shown. Each benefit is counted once.</p>
            ) : (
              <section aria-labelledby="waiting-heading" className="flex flex-col gap-2">
                <h2 id="waiting-heading" className="text-xl font-bold">Waiting over {data.settings.remindDays} days (Foundry team only)</h2>
                {waiting.length === 0 ? <p className="text-sm text-[#4A4A4A]">Nothing is stuck.</p> : (
                  <ul className="flex flex-col gap-1 text-sm">
                    {waiting.map((o) => (
                      <li key={o.ref}><Link href={`/pipeline/${o.ref}`} className="text-[#3A2658] underline underline-offset-4">{o.ref}</Link> {o.title} · {o.stage} for {daysSince(o.status_since, now)} days</li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        );
      }}
    </RolePage>
  );
}
