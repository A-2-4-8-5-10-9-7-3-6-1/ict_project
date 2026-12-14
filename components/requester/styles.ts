export const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F]";
export const inputClass = `w-full rounded-md border border-[#767676] bg-white px-3 py-2 text-base text-[#141414] placeholder:text-[#5E5E5E] ${focusRing}`;
export const inputErrorClass = "border-2 border-[#DA1007]";
export const labelClass = "text-base font-semibold text-[#141414]";
export const hintClass = "text-sm text-[#5E5E5E]";
export const errorTextClass = "text-sm font-medium text-[#A30C05]";
export const primaryButtonClass = `rounded-md bg-[#B62E5F] px-6 py-3 text-base font-semibold text-white hover:bg-[#9A2650] disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;
export const secondaryButtonClass = `rounded-md border border-[#767676] bg-white px-6 py-3 text-base text-[#141414] hover:bg-[#F4F4F4] ${focusRing}`;
export const pillClass = `inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#767676] bg-white px-4 py-2 text-sm has-[:checked]:border-2 has-[:checked]:border-[#3A2658] has-[:checked]:bg-[#EFEBF5] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#B62E5F]`;

export const STAGE_CHIP_CLASS: Record<string, string> = {
  Review: "border-[#3A2658] bg-white text-[#3A2658]",
  Paused: "border-[#B8860B] bg-[#FCEFCB] text-[#141414]",
  "In progress": "border-[#3A2658] bg-[#EFEBF5] text-[#3A2658]",
  Live: "border-[#3A2658] bg-[#3A2658] text-white",
  Deferred: "border-[#5E5E5E] bg-[#F4F4F4] text-[#141414]",
  Closed: "border-[#5E5E5E] bg-[#F4F4F4] text-[#141414]",
};
export const chipBase = "inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold";
