import type { Flag } from "@/lib/pipeline";

// Colours follow the mid-fi hand-off notes (all pass WCAG AA on their fill).
const STYLES: Record<Flag["kind"], string> = {
  alert: "border-[#DA1007] bg-[#FDE7E6] text-[#A30C05]",
  data: "border-[#B8860B] bg-[#FCEFCB] text-[#141414]",
  duplicate: "border-[#3A2658] bg-[#EFEBF5] text-[#3A2658]",
  fast: "border-[#B62E5F] bg-white text-[#B62E5F]",
  escalated: "border-[#842C7E] bg-[#F5E9F4] text-[#842C7E]",
  info: "border-[#5E5E5E] bg-[#F4F4F4] text-[#141414]",
};

export function FlagChip({ flag }: { flag: Flag }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${STYLES[flag.kind]}`}
    >
      {flag.label}
    </span>
  );
}
