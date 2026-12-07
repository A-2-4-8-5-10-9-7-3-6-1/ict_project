// The look of the governance dashboard, in one place: plain class strings.
// This file must stay inside components/: Tailwind only creates CSS for
// classes it finds in app/ and components/ (tailwind.config.ts "content").
//
// Colours are the named LSBU colours from tailwind.config.ts (lsbu-purple,
// lsbu-raspberry and so on), never hex codes, as the team build rules say.
// Sizes follow the rules' type scale and 8px spacing grid.

// Every link gets the same raspberry focus ring (keyboard users)
export const focusRing = "focus-visible:ring-2 focus-visible:ring-lsbu-raspberry focus-visible:ring-offset-2";

// Text
export const pageTitleClass = "text-3xl font-bold text-lsbu-ink"; // 32px
export const sectionTitleClass = "text-xl font-bold text-lsbu-ink"; // 20px
export const cardTitleClass = "text-base font-semibold text-lsbu-ink"; // 16px
export const midTextClass = "text-sm text-lsbu-mid"; // secondary text
export const hintTextClass = "text-xs text-lsbu-hint"; // hints and labels under values
export const bigNumberClass = "text-3xl font-bold leading-tight text-lsbu-ink";
// Text for something that needs attention (only ever next to words like "stuck")
export const alertTextClass = "font-semibold text-lsbu-red-text";

// Boxes
// A card: white, 1px line border, 12px padding (headline numbers)
export const cardClass = "rounded-lg border border-lsbu-line bg-white p-3";
// A panel: the same, with 16px padding (charts and lists)
export const panelClass = "rounded-lg border border-lsbu-line bg-white p-4";
// An info box: grey, no border (the footer note)
export const infoBoxClass = "rounded-lg bg-lsbu-grey px-4 py-2 text-sm text-lsbu-mid";

// Bars (simple CSS: a coloured box whose width is a percentage).
// The number is always written next to the bar, so colour is never the only signal.
export const activeBarClass = "h-4 rounded-sm bg-lsbu-purple"; // Review, In progress, Live
export const onHoldBarClass = "h-4 rounded-sm border border-lsbu-purple bg-lsbu-lavender"; // Paused, Deferred, Closed
// Estimated = dashed outline, actual = filled (never stacked or added)
export const estimatedBarClass = "h-4 rounded-sm border-2 border-dashed border-lsbu-purple bg-white";
export const actualBarClass = "h-4 rounded-sm bg-lsbu-raspberry";

// Tables
export const tableClass = "w-full border-collapse border border-lsbu-line text-left text-sm";
export const thClass = "border-b border-lsbu-line bg-lsbu-grey px-3 py-1 font-semibold text-lsbu-ink";
export const tdClass = "border-b border-lsbu-soft px-3 py-0.5 text-lsbu-ink";

// Links to a request (/pipeline/AIF-014): raspberry, as the rules say
export const linkClass = `whitespace-nowrap rounded-sm font-medium text-lsbu-raspberry underline underline-offset-4 ${focusRing}`;

// "Stuck" pill: red border, red text, always with the word
export const stuckBadgeClass =
  "inline-flex items-center rounded-full border border-lsbu-red bg-white px-2 py-0.5 text-xs font-semibold text-lsbu-red-text";

export const errorTextClass = "text-sm text-lsbu-red-text";
