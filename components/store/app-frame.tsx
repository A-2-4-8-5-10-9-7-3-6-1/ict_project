"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Role } from "@/lib/store/types";
import { HOME, ROLE_NAMES, useStore, type Me } from "./store-provider";

export const MENUS: Record<Role, { label: string; href: string }[]> = {
  requester: [
    { label: "Submit an idea", href: "/submit" },
    { label: "My requests", href: "/my-requests" },
    { label: "To test", href: "/to-test" },
  ],
  dpm: [
    { label: "Pipeline", href: "/pipeline" },
    { label: "Triage meeting", href: "/triage" },
    { label: "Benefits", href: "/benefits" },
    { label: "Governance summary", href: "/governance" },
    { label: "Settings", href: "/settings" },
  ],
  triage: [
    { label: "Triage meeting", href: "/triage" },
    { label: "Pipeline", href: "/pipeline" },
    { label: "Governance summary", href: "/governance" },
  ],
  engineer: [
    { label: "My work", href: "/my-work" },
    { label: "Pipeline", href: "/pipeline" },
  ],
  governance: [{ label: "Governance summary", href: "/governance" }],
};

const ROLE_ORDER: Role[] = ["dpm", "triage", "engineer", "governance", "requester"];
const focusYellow = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3C148]";

function ViewingAs() {
  const { data, me, setMe } = useStore();
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm text-white/80">
      Viewing as
      <select
        value={me?.person.id ?? ""}
        onChange={(e) => {
          const id = e.target.value || null;
          setMe(id);
          router.push(id ? HOME[data.roles[id] ?? "requester"] : "/");
        }}
        className={`max-w-64 rounded-md border border-white/60 bg-[#3A2658] px-2 py-1 text-sm text-white ${focusYellow}`}
      >
        <option value="">Choose a person</option>
        {ROLE_ORDER.map((role) => (
          <optgroup key={role} label={ROLE_NAMES[role]}>
            {data.people
              .filter((p) => (data.roles[p.id] ?? "requester") === role)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name}
                  {p.department ? ` (${p.department})` : ""}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

export function AppFrame({ active, children }: { active: string; children: React.ReactNode }) {
  const { me } = useStore();
  const menu = me ? MENUS[me.role] : [];
  return (
    <div className="min-h-screen bg-white text-[#141414]">
      <header className="bg-[#3A2658] text-white">
        <div className="flex min-h-16 flex-wrap items-center gap-x-8 gap-y-2 px-8 py-2">
          <span className="rounded-md border border-dashed border-white px-2 py-1 text-xs font-semibold">LSBU logo</span>
          <Link href="/" className={`whitespace-nowrap text-xl font-bold ${focusYellow}`}>AI Foundry</Link>
          <nav aria-label="Main menu" className="flex items-stretch gap-6 self-stretch">
            {menu.map((item) => {
              const isActive = item.href === active;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center border-b-[5px] pt-[5px] text-sm font-medium ${focusYellow} ${
                    isActive ? "border-[#F3C148] text-white" : "border-transparent text-white/80 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            {me && <span className="text-sm text-white/80">{ROLE_NAMES[me.role]}</span>}
            <ViewingAs />
          </div>
        </div>
      </header>
      <main className="flex flex-col gap-8 px-8 py-8">{children}</main>
    </div>
  );
}

export function RolePage({
  roles,
  active,
  message,
  children,
}: {
  roles: Role[];
  active: string;
  message: string;
  children: (me: Me) => React.ReactNode;
}) {
  const { ready, me } = useStore();
  let body: React.ReactNode;
  if (!ready) body = <p className="text-sm text-[#5E5E5E]">Loading…</p>;
  else if (!me)
    body = (
      <p role="status">
        Choose who you are with <strong>Viewing as</strong> at the top of the page, or go to the{" "}
        <Link href="/" className="text-[#3A2658] underline underline-offset-4">start page</Link>.
      </p>
    );
  else if (!roles.includes(me.role)) body = <p role="status">{message}</p>;
  else body = children(me);
  return <AppFrame active={active}>{body}</AppFrame>;
}
