// Sections 8-9 of the dashboard: individual requests.
// Only the Digital Project Manager and engineers get this part; the page
// (app/(governance)/governance/page.tsx) never loads or shows it for governance.

import Link from "next/link";
import { formatDays, type DeliveredItem, type WaitingItem } from "@/lib/governance";
import {
  errorTextClass,
  hintTextClass,
  linkClass,
  midTextClass,
  sectionTitleClass,
  stuckBadgeClass,
  tableClass,
  tdClass,
  thClass,
} from "./styles";

export function TeamLists({
  waitingItems,
  delivered,
  error,
}: {
  waitingItems: WaitingItem[];
  delivered: DeliveredItem[];
  error: string | null;
}) {
  return (
    <div className="flex flex-col gap-8 border-t border-lsbu-soft pt-8">
      <p className={midTextClass}>For the Foundry team only: governance does not see the lists below.</p>
      {error && <p role="alert" className={errorTextClass}>Could not load the lists: {error}</p>}

      {/* ---------- 8. Waiting and stuck (longest wait first) ---------- */}
      <section aria-labelledby="waiting-list-title">
        <h2 id="waiting-list-title" className={`${sectionTitleClass} mb-2`}>Waiting and stuck</h2>
        {waitingItems.length === 0 ? (
          <p className={midTextClass}>Nothing is waiting.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th scope="col" className={thClass}>Ref</th>
                  <th scope="col" className={thClass}>Title</th>
                  <th scope="col" className={thClass}>Business area</th>
                  <th scope="col" className={thClass}>Stage</th>
                  <th scope="col" className={thClass}>Days waiting</th>
                  <th scope="col" className={thClass}>Stuck?</th>
                </tr>
              </thead>
              <tbody>
                {waitingItems.map((item) => (
                  <tr key={item.ref}>
                    <td className={tdClass}>
                      <Link href={`/pipeline/${item.ref}`} className={linkClass}>{item.ref}</Link>
                    </td>
                    <td className={tdClass}>{item.title}</td>
                    <td className={tdClass}>{item.department}</td>
                    <td className={tdClass}>
                      {item.stage}
                      {/* e.g. "Waiting on requester (2 reminders sent)" */}
                      {item.status_detail && <span className={`${hintTextClass} block`}>{item.status_detail}</span>}
                    </td>
                    <td className={tdClass}>{formatDays(item.days_waiting)}</td>
                    <td className={tdClass}>{item.is_stuck && <span className={stuckBadgeClass}>Stuck</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ---------- 9. Delivered (Live) ---------- */}
      <section aria-labelledby="delivered-title">
        <h2 id="delivered-title" className={`${sectionTitleClass} mb-2`}>Delivered (Live)</h2>
        {delivered.length === 0 ? (
          <p className={midTextClass}>Nothing is live yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th scope="col" className={thClass}>Ref</th>
                  <th scope="col" className={thClass}>Title</th>
                  <th scope="col" className={thClass}>Business area</th>
                </tr>
              </thead>
              <tbody>
                {delivered.map((item) => (
                  <tr key={item.ref}>
                    <td className={`${tdClass} whitespace-nowrap font-medium`}>{item.ref}</td>
                    <td className={tdClass}>{item.title}</td>
                    <td className={tdClass}>{item.department}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
