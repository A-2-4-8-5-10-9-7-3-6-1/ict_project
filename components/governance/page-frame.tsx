// The frame around the governance page, as the team build rules describe it:
// a 64px purple top bar with the LSBU logo placeholder, "AI Foundry", the
// menu for the signed-in person's role and their role on the right; then the
// page content with 32px side padding.

import Link from "next/link";
import { ROLE_NAMES, type AppRole } from "@/lib/governance";
import { focusRing } from "./styles";

// The menu each role sees (team build rules, "Role / Menu items")
const MENUS: Record<AppRole, { label: string; href: string }[]> = {
  requester: [
    { label: "Submit an idea", href: "/submit" },
    { label: "My requests", href: "/my-requests" },
    { label: "To test", href: "/to-test" },
  ],
  dpm: [
    { label: "Pipeline", href: "/pipeline" },
    { label: "Benefits", href: "/benefits" },
    { label: "Governance summary", href: "/governance" },
    { label: "Settings", href: "/settings" },
  ],
  engineer: [{ label: "My work", href: "/my-work" }],
  governance: [{ label: "Governance summary", href: "/governance" }],
};

// This page's address, so its menu item can be shown as the active one
const THIS_PAGE = "/governance";

export function PageFrame({ role, children }: { role: AppRole | null; children: React.ReactNode }) {
  const menu = role ? MENUS[role] : [];
  return (
    <div className="min-h-screen bg-white text-lsbu-ink">
      <header className="h-16 bg-lsbu-purple text-white">
        <div className="flex h-full items-center gap-8 px-8">
          {/* Placeholder until we have the LSBU logo file */}
          <span className="rounded-md border border-dashed border-white px-2 py-1 text-xs font-semibold">LSBU logo</span>
          <span className="whitespace-nowrap text-xl font-bold">AI Foundry</span>
          <nav aria-label="Main menu" className="flex h-full items-stretch gap-6">
            {menu.map((item) => {
              const active = item.href === THIS_PAGE;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  // Active: white with a 5px yellow underline. Others: pale purple-white.
                  className={`flex items-center border-b-[5px] pt-[5px] text-sm font-medium ${focusRing} ${
                    active ? "border-lsbu-yellow text-white" : "border-transparent text-white/80 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          {role && <span className="ml-auto text-sm text-white/80">{ROLE_NAMES[role]}</span>}
        </div>
      </header>
      <main className="flex flex-col gap-8 px-8 py-4">{children}</main>
    </div>
  );
}
