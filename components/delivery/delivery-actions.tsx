"use client";

import { useState } from "react";
import { useStore } from "@/components/store/store-provider";
import { RuleError, markLive, today, updateDelivery } from "@/lib/store/actions";
import { formatDate, readyForLive, type DeliveryItem } from "@/lib/delivery";
import type { Opportunity } from "@/lib/store/types";

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F]";
const inputClass = `w-full rounded-md border border-[#767676] bg-white px-3 py-2 text-sm text-[#141414] placeholder:text-[#5E5E5E] ${focusRing}`;
const purpleButton = `rounded-md bg-[#3A2658] px-4 py-2 text-sm font-medium text-white hover:bg-[#2C1D44] disabled:opacity-50 ${focusRing}`;
const outlineButton = `rounded-md border border-[#3A2658] bg-white px-4 py-2 text-sm font-medium text-[#3A2658] hover:bg-[#EFEBF5] disabled:opacity-50 ${focusRing}`;
const sectionClass = "flex flex-col gap-3 border-t border-[#C4C4C4] pt-6";

export function DeliveryActions({ item }: { item: DeliveryItem }) {
  const { data, run } = useStore();
  const [note, setNote] = useState("");
  const [ownerId, setOwnerId] = useState(item.business_owner_id ?? "");
  const [engineerId, setEngineerId] = useState("");
  const [dpia, setDpia] = useState(item.dpia_status);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const now = new Date();

  function act(fn: Parameters<typeof run>[0], done: string) {
    try {
      run(fn);
      setMessage({ ok: true, text: done });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof RuleError ? err.message : "Not saved." });
    }
  }
  const ready = readyForLive(item);
  if (item.stage !== "In progress") return null;

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="progress-update" className={sectionClass}>
        <h3 id="progress-update" className="font-semibold">Add a progress update</h3>
        <p className="text-sm text-[#4A4A4A]">Shown to the requester in plain words.</p>
        <label htmlFor="note" className="sr-only">Progress update</label>
        <input id="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. First version working on test data" className={inputClass} />
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={!note.trim()} className={outlineButton}
            onClick={() => { act((d) => updateDelivery(d, item.ref, { status_detail: note.trim() }), "Progress update saved."); setNote(""); }}>
            Add update
          </button>
          <button type="button" disabled={!item.business_owner_id} className={purpleButton}
            onClick={() => act((d) => updateDelivery(d, item.ref, { status_detail: `Owner testing - sent to ${item.business_owner} on ${formatDate(today(now))}` }), `Sent to ${item.business_owner} to test. It appears under To test for them.`)}>
            Send to the business owner to test
          </button>
        </div>
        {!item.business_owner_id && <p className="text-sm text-[#4A4A4A]">Confirm the business owner first.</p>}
      </section>

      <section aria-labelledby="people-heading" className={sectionClass}>
        <h3 id="people-heading" className="font-semibold">Business owner and engineer</h3>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="owner" className="text-sm font-medium">Business owner</label>
            <div className="flex gap-2">
              <select id="owner" value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className={inputClass}>
                <option value="">Choose a person</option>
                {data.people.filter((p) => data.roles[p.id] === "requester").map((p) => <option key={p.id} value={p.id}>{p.full_name}{p.department ? ` (${p.department})` : ""}</option>)}
              </select>
              <button type="button" disabled={!ownerId || ownerId === item.business_owner_id} className={outlineButton}
                onClick={() => act((d) => updateDelivery(d, item.ref, { business_owner_id: ownerId }), "Business owner confirmed. They need to test it.")}>Save</button>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="engineer" className="text-sm font-medium">Engineer</label>
            <div className="flex gap-2">
              <select id="engineer" value={engineerId} onChange={(e) => setEngineerId(e.target.value)} className={inputClass}>
                <option value="">{item.engineer ?? "Choose an engineer"}</option>
                {data.people.filter((p) => data.roles[p.id] === "engineer").map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
              </select>
              <button type="button" disabled={!engineerId} className={outlineButton}
                onClick={() => act((d) => updateDelivery(d, item.ref, { engineer_id: engineerId }), "Engineer assigned.")}>Save</button>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="dpia-status" className="text-sm font-medium">Data protection impact assessment</label>
            <div className="flex gap-2">
              <select id="dpia-status" value={dpia} onChange={(e) => setDpia(e.target.value)} className={inputClass}>
                {["Not needed", "Required", "In progress", "Done"].map((o) => <option key={o}>{o}</option>)}
              </select>
              <button type="button" disabled={dpia === item.dpia_status} className={outlineButton}
                onClick={() => act((d) => updateDelivery(d, item.ref, { dpia_status: dpia as Opportunity["dpia_status"] }), "DPIA status saved.")}>Save</button>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="golive-heading" className={sectionClass}>
        <h3 id="golive-heading" className="font-semibold">Go live</h3>
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" disabled={!ready}
            className={`rounded-md bg-[#B62E5F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#9A2650] disabled:cursor-not-allowed disabled:bg-[#C4C4C4] disabled:text-[#141414] ${focusRing}`}
            onClick={() => act((d) => markLive(d, item.ref, new Date()), "It's Live. The requester sees this in My requests, and the benefit check is now due.")}>
            Mark as Live
          </button>
          <p className="text-sm text-[#4A4A4A]">{ready ? "Every check is done." : "Available when every check above is done."}</p>
        </div>
      </section>
      <p aria-live="polite" className={`text-sm ${message?.ok ? "text-[#1E6B30]" : "text-[#A30C05]"}`}>{message?.text}</p>
    </div>
  );
}
