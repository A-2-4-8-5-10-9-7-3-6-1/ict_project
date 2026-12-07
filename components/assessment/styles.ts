// The look of the assessment screen, in one place: plain class strings.
// This file must stay inside components/: Tailwind only creates CSS for
// classes it finds in app/, components/, pages/ and src/
// (tailwind.config.ts "content"). Classes written only in lib/ get no CSS.
//
// The colours are the AI Foundry brand colours, the same as the pipeline
// board (app/pipeline/page.tsx):
//   #3A2658 purple   #B62E5F main button / focus   #141414 text
//   #5E5E5E grey text   #D9D9D9 lines   #F4F4F4 grey fill
//   #FCEFCB + #B8860B data warning   #A30C05 error text

// Every focusable control gets the same pink focus ring (keyboard users)
const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B62E5F]";

// A section of the page: a line above it, then a bold heading
export const sectionClass = "flex flex-col gap-4 border-t border-[#D9D9D9] pt-6";
export const sectionTitleClass = "text-lg font-bold text-[#141414]";
export const greyTextClass = "text-sm text-[#5E5E5E]";

// Form fields
export const inputClass = `w-full rounded-md border border-[#767676] bg-white px-3 py-2 text-sm text-[#141414] ${focusRing}`;
export const selectClass = inputClass;
export const textareaClass = `${inputClass} min-h-24`;
// The small 1-5 box next to each criterion
export const scoreBoxClass = `w-16 rounded-md border border-[#767676] bg-white px-2 py-2 text-center text-sm text-[#141414] ${focusRing}`;

// Buttons
const buttonBase = `rounded-md px-5 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;
// Filled pink: the main decision (Approve)
export const primaryButtonClass = `${buttonBase} bg-[#B62E5F] text-white hover:bg-[#9A2650]`;
// Filled purple: the "Save ..." buttons
export const saveButtonClass = `${buttonBase} bg-[#3A2658] text-white hover:bg-[#2C1D44]`;
// White with a purple outline: other actions (Defer, Close)
export const outlineButtonClass = `${buttonBase} border border-[#3A2658] bg-white text-[#3A2658] hover:bg-[#EFEBF5]`;
// Dashed outline: "Pause and ask the requester"
export const dashedButtonClass = `${buttonBase} border border-dashed border-[#3A2658] bg-white text-[#3A2658] hover:bg-[#EFEBF5]`;
// Added to a button when it is the chosen one
export const chosenClass = "ring-2 ring-[#3A2658] ring-offset-2";

// Small rounded tags (like the flag chips on the pipeline board)
export const tagClass =
  "inline-flex items-center rounded-full border border-[#5E5E5E] bg-white px-3 py-1 text-xs font-medium text-[#141414]";
export const clickableTagClass = `${tagClass} hover:bg-[#F4F4F4] ${focusRing}`;

// Yellow box for data protection warnings
export const warningBoxClass =
  "rounded-md border border-[#B8860B] bg-[#FCEFCB] p-4 text-sm text-[#141414]";

// Messages after saving
export const errorTextClass = "text-sm text-[#A30C05]";
export const successTextClass = "text-sm text-[#1E6B30]";
