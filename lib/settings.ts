export const OUTCOME_GROUPS: Record<string, string> = {
  accepted: "Approved",
  needs_information: "Paused",
  deferred: "Deferred",
  declined: "Closed",
  duplicate: "Closed",
  redirected: "Closed",
  no_build_required: "Closed",
};

export function labelFor(code: string): string {
  const words = code.toLowerCase().split("_").join(" ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function codeFor(label: string): string {
  return label
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}
