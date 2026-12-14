"use client";

import { useRouter } from "next/navigation";
import { HOME, ROLE_NAMES, useStore } from "@/components/store/store-provider";
import type { Role } from "@/lib/store/types";

const WHAT_THEY_DO: Record<Role, string> = {
  requester: "Submit an idea, follow it in My requests, answer questions, and test a solution you own.",
  dpm: "Run the pipeline: assess and decide, send requests to the triage panel, manage delivery, review benefits.",
  triage: "Go through the triage meeting agenda and record the panel's decisions.",
  engineer: "See the work assigned to you and post progress updates.",
  governance: "Read the governance summary: totals only, never individual requests.",
};
const SUGGESTED: { name: string; role: Role; why?: string }[] = [
  { name: "Khadar Elmi", role: "dpm" },
  { name: "Lucas Valadares", role: "triage" },
  { name: "Tariq Al-Rashidi", role: "engineer" },
  { name: "Wanjiru Kamau", role: "governance" },
  { name: "Sabrina Talukder", role: "requester", why: "Has a new idea in Review." },
  { name: "Morag Sinclair", role: "requester", why: "The team has asked her a question." },
  { name: "Tomasz Zieliński", role: "requester", why: "Business owner with a solution to test." },
];

export default function StartPage() {
  const { data, setMe, reset, ready } = useStore();
  const router = useRouter();

  return (
    <div className="min-h-screen bg-white text-[#141414]">
      <header className="flex h-16 items-center gap-8 bg-[#3A2658] px-8 text-white">
        <span className="rounded-md border border-dashed border-white px-2 py-1 text-xs font-semibold">LSBU logo</span>
        <span className="text-xl font-bold">AI Foundry</span>
      </header>
      <main className="mx-auto flex max-w-5xl flex-col gap-8 px-8 py-10">
        <header className="flex flex-col gap-3">
          <h1 className="text-4xl font-bold">Who are you?</h1>
          <p className="text-lg text-[#4A4A4A]">
            This prototype uses made-up test data, saved in this browser. Choose a person to see the AI Foundry app as
            them. You can switch at any time with <strong>Viewing as</strong> at the top of each page.
          </p>
        </header>
        <ul className="grid gap-4 md:grid-cols-2">
          {SUGGESTED.map(({ name, role, why }) => {
            const person = data.people.find((p) => p.full_name === name);
            if (!person) return null;
            return (
              <li key={name}>
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => {
                    setMe(person.id);
                    router.push(HOME[data.roles[person.id] ?? role]);
                  }}
                  className="flex h-full w-full flex-col items-start gap-1 rounded-md border border-[#8A8A8A] p-5 text-left hover:border-[#3A2658] hover:bg-[#EFEBF5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F]"
                >
                  <span className="text-sm font-semibold text-[#B62E5F]">{ROLE_NAMES[data.roles[person.id] ?? role]}</span>
                  <span className="text-lg font-semibold">{person.full_name}</span>
                  <span className="text-sm text-[#4A4A4A]">{why ?? WHAT_THEY_DO[role]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
