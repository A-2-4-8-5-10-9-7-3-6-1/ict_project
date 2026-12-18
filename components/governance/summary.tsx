// Sections 1-7 of the benefits and governance dashboard: totals only.
// Everyone who may open the page (DPM, engineers, governance) sees this part.
// It only draws the numbers it is given; the loading happens in
// app/(governance)/governance/page.tsx.
//
// Two rules from the client:
//  - Estimated and actual are always shown side by side, NEVER added together.
//  - Hours are never turned into pounds.
// Every bar has its number written next to it, so nothing relies on colour.

import {
  barPercent,
  formatDays,
  formatHours,
  formatPounds,
  ideasAt,
  total,
  type Summary,
} from "@/lib/governance";
import { CLOSED, DEFERRED, IN_PROGRESS, LIVE, PAUSED, REVIEW, type Stage } from "@/lib/stages";
import {
  activeBarClass,
  actualBarClass,
  alertTextClass,
  bigNumberClass,
  cardClass,
  cardTitleClass,
  estimatedBarClass,
  hintTextClass,
  infoBoxClass,
  midTextClass,
  onHoldBarClass,
  pageTitleClass,
  panelClass,
  sectionTitleClass,
  tableClass,
  tdClass,
  thClass,
} from "./styles";

// The longest bar fills 80% of its row, leaving room for the number after it
const LONGEST_BAR = 0.8;

export function GovernanceSummary({ summary, today }: { summary: Summary; today: string }) {
  const { stages, benefits, wordsBenefits, areas, waiting } = summary;

  // Benefit totals. Each total() adds up ONE column, so estimated and
  // actual stay separate numbers.
  const estHours = total(benefits, "est_hours_per_year");
  const actualHours = total(benefits, "actual_hours_per_year");
  const estPounds = total(benefits, "est_gbp_per_year");
  const actualPounds = total(benefits, "actual_gbp_per_year");

  // Pipeline numbers
  const live = ideasAt(stages, LIVE);
  const inPipeline = ideasAt(stages, REVIEW) + ideasAt(stages, IN_PROGRESS) + ideasAt(stages, PAUSED);
  const waitingCount = total(waiting, "waiting");
  const stuckCount = total(waiting, "stuck");
  const longestWait = Math.max(0, ...waiting.map((w) => Number(w.longest_wait_days)));

  return (
    <div className="flex flex-col gap-4">
      {/* ---------- 1. Header ---------- */}
      <header className="flex flex-wrap items-baseline gap-x-4">
        <h1 className={pageTitleClass}>Pipeline and benefits summary</h1>
        <p className={midTextClass}>Built from live data on {today}</p>
      </header>

      {/* ---------- 2. Headline cards ---------- */}
      <section aria-label="Headline numbers" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* The first card has a yellow accent bar on top, as in the design */}
        <div className={`${cardClass} border-t-4 border-t-lsbu-yellow`}>
          <h2 className={cardTitleClass}>Staff time saved</h2>
          <p>
            <span className={bigNumberClass}>{Math.round(actualHours).toLocaleString("en-GB")} hours</span>{" "}
            <span className={midTextClass}>a year, actual</span>
          </p>
          <p className={midTextClass}>Estimated: {formatHours(estHours)}</p>
        </div>

        <div className={cardClass}>
          <h2 className={cardTitleClass}>Financial benefit</h2>
          <p>
            <span className={bigNumberClass}>{formatPounds(actualPounds)}</span>{" "}
            <span className={midTextClass}>a year, actual</span>
          </p>
          <p className={midTextClass}>Estimated: {formatPounds(estPounds)} a year</p>
        </div>

        <div className={cardClass}>
          <h2 className={cardTitleClass}>Live</h2>
          <p>
            <span className={bigNumberClass}>{live}</span>{" "}
            <span className={midTextClass}>{live === 1 ? "solution" : "solutions"} live</span>
          </p>
          <p className={midTextClass}>Delivered and in use</p>
        </div>

        <div className={cardClass}>
          <h2 className={cardTitleClass}>In the pipeline</h2>
          <p>
            <span className={bigNumberClass}>{inPipeline}</span>{" "}
            <span className={midTextClass}>opportunities</span>
          </p>
          <p className="text-sm">
            {waitingCount} waiting,{" "}
            {/* Red only when something is stuck; the word "stuck" is always there */}
            <span className={stuckCount > 0 ? alertTextClass : ""}>{stuckCount} stuck</span>
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* ---------- 3. Where opportunities are ---------- */}
        <section className={`${panelClass} xl:col-span-5`} aria-labelledby="stages-title">
          <h2 id="stages-title" className={sectionTitleClass}>Where opportunities are</h2>
          <p className={`${hintTextClass} mb-2`}>Number at each stage</p>
          <StageBars stages={stages} names={[REVIEW, IN_PROGRESS, LIVE]} barClass={activeBarClass} />
          <h3 className={`${hintTextClass} mt-2 border-t border-dashed border-lsbu-soft pt-2 font-semibold uppercase`}>
            On hold or closed
          </h3>
          <StageBars stages={stages} names={[PAUSED, DEFERRED, CLOSED]} barClass={onHoldBarClass} />
        </section>

        {/* ---------- 4. Benefits ---------- */}
        <section className={`${panelClass} xl:col-span-7`} aria-labelledby="benefits-title">
          <div className="flex flex-wrap items-start justify-between gap-x-4">
            <div>
              <h2 id="benefits-title" className={sectionTitleClass}>Benefits</h2>
              <p className={hintTextClass}>Estimated and actual, side by side. Never added together.</p>
            </div>
            {/* Legend: what the two kinds of bar mean */}
            <div className="flex gap-4 text-sm" aria-hidden="true">
              <span className="flex items-center gap-2"><span className={`${estimatedBarClass} inline-block w-6`} /> Estimated</span>
              <span className="flex items-center gap-2"><span className={`${actualBarClass} inline-block w-6`} /> Actual</span>
            </div>
          </div>

          {/* Hours and pounds each get their own scale, so they are never compared or mixed */}
          <div className="mt-2 grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-2">
            <EstimatedVsActual title="Staff time saved" estimated={estHours} actual={actualHours} format={formatHours} />
            <EstimatedVsActual title="Financial benefit" estimated={estPounds} actual={actualPounds} format={formatPounds} />
          </div>

          {/* The four categories recorded in words: counted, not totalled */}
          <h3 className={`${cardTitleClass} mt-2 border-t border-lsbu-soft pt-2`}>Recorded in words</h3>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-4">
            {wordsBenefits.map((w) => (
              <div key={w.category}>
                <dt>
                  {w.category}: <span className="font-semibold">{w.open_ideas} recorded</span>
                </dt>
                <dd className={hintTextClass}>
                  High {w.rated_high} · Medium {w.rated_medium} · Low {w.rated_low}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* ---------- 5. By business area ---------- */}
        <section className="xl:col-span-8" aria-labelledby="areas-title">
          <h2 id="areas-title" className={`${sectionTitleClass} mb-1`}>By business area</h2>
          {/* Scrolls sideways on a narrow screen (or at 200% zoom) instead of overlapping */}
          <div className="overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th scope="col" className={thClass}>Business area</th>
                  <th scope="col" className={thClass}>Open</th>
                  <th scope="col" className={thClass}>Live</th>
                  <th scope="col" className={thClass}>Time saved, estimated</th>
                  <th scope="col" className={thClass}>Time saved, actual</th>
                  <th scope="col" className={thClass}>£, estimated</th>
                  <th scope="col" className={thClass}>£, actual</th>
                </tr>
              </thead>
              <tbody>
                {areas.map((a) => (
                  <tr key={a.department}>
                    <th scope="row" className={`${tdClass} font-normal`}>{a.department}</th>
                    <td className={tdClass}>{a.open_ideas}</td>
                    <td className={tdClass}>{a.live_ideas}</td>
                    <td className={tdClass}>{formatHours(a.est_hours_per_year)}</td>
                    <td className={tdClass}>{formatHours(a.actual_hours_per_year)}</td>
                    <td className={tdClass}>{formatPounds(a.est_gbp_per_year)}</td>
                    <td className={tdClass}>{formatPounds(a.actual_gbp_per_year)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ---------- 6. Waiting ---------- */}
        <section className={`${panelClass} xl:col-span-4 xl:mt-8`} aria-labelledby="waiting-title">
          <h2 id="waiting-title" className={sectionTitleClass}>Waiting</h2>
          <p className={hintTextClass}>In {REVIEW} or {PAUSED}</p>
          <dl className="mt-2 grid grid-cols-3 gap-2">
            <div>
              <dt className={midTextClass}>Waiting</dt>
              <dd className={bigNumberClass}>{waitingCount}</dd>
            </div>
            <div>
              <dt className={midTextClass}>Longest wait</dt>
              <dd className={bigNumberClass}>{formatDays(longestWait)}</dd>
            </div>
            <div>
              <dt className={midTextClass}>Stuck</dt>
              <dd className={`${bigNumberClass} ${stuckCount > 0 ? "text-lsbu-red-text" : ""}`}>{stuckCount}</dd>
            </div>
          </dl>
          {/* The same numbers split by stage */}
          <ul className="mt-2 flex flex-col gap-1 border-t border-lsbu-soft pt-2 text-sm">
            {waiting.map((w) => (
              <li key={w.stage}>
                <span className="font-semibold">{w.stage}:</span> {w.waiting} waiting, longest{" "}
                {formatDays(w.longest_wait_days)}
                {w.stage === PAUSED && `, ${w.stuck} stuck`}
              </li>
            ))}
          </ul>
          <p className={`${hintTextClass} mt-2`}>Stuck = {PAUSED} for more than 14 days.</p>
        </section>
      </div>

      {/* ---------- 7. Footer ---------- */}
      <p className={infoBoxClass}>Summary only: individual requests are not shown. Each benefit is counted once.</p>
    </div>
  );
}

// One bar per stage. Every bar is measured against the biggest stage,
// so the lengths can be compared across both groups.
function StageBars({ stages, names, barClass }: { stages: Summary["stages"]; names: Stage[]; barClass: string }) {
  const biggest = Math.max(0, ...stages.map((s) => Number(s.ideas)));
  return (
    <ul className="flex flex-col gap-1">
      {names.map((name) => {
        const ideas = ideasAt(stages, name);
        return (
          <li key={name} className="flex items-center gap-4 text-sm">
            <span className="w-24 shrink-0">{name}</span>
            <span className="flex flex-1 items-center gap-2">
              {/* The bar: a box whose width is this stage's share of the biggest stage */}
              <span className={barClass} style={{ width: `${barPercent(ideas, biggest) * LONGEST_BAR}%` }} />
              <span className="font-semibold">{ideas}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// An outlined bar (estimated) and a filled bar (actual) on the same scale.
// The scale is 0 to whichever of the two is bigger.
function EstimatedVsActual({
  title,
  estimated,
  actual,
  format,
}: {
  title: string;
  estimated: number;
  actual: number;
  format: (n: number) => string;
}) {
  const max = Math.max(estimated, actual);
  return (
    <div>
      <h3 className={cardTitleClass}>{title}</h3>
      <p className={hintTextClass}>Own scale: 0 to {format(max)}</p>
      <BarRow label="Estimated" barClass={estimatedBarClass} percent={barPercent(estimated, max)} value={format(estimated)} />
      <BarRow label="Actual" barClass={actualBarClass} percent={barPercent(actual, max)} value={format(actual)} />
    </div>
  );
}

// One labelled bar: "Estimated [-----] 940 hours a year"
function BarRow({ label, barClass, percent, value }: { label: string; barClass: string; percent: number; value: string }) {
  return (
    <div className="mt-1 flex items-center gap-2">
      <span className={`${hintTextClass} w-16 shrink-0`}>{label}</span>
      <span className="flex flex-1 items-center gap-2">
        {/* The longest bar fills 60% of the row: the rest is room for the value */}
        <span className={barClass} style={{ width: `${percent * 0.6}%` }} />
        <span className="whitespace-nowrap text-sm font-semibold">{value}</span>
      </span>
    </div>
  );
}
