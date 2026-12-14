export type IdeaRow = { title: string; problem: string; department: string; contactId: string };

export const EMPTY_ROW: IdeaRow = { title: "", problem: "", department: "", contactId: "" };

export function isBlank(row: IdeaRow): boolean {
  return !row.title.trim() && !row.problem.trim() && !row.department && !row.contactId;
}

export function rowErrors(rows: IdeaRow[]): Record<number, string> {
  const errors: Record<number, string> = {};
  rows.forEach((row, i) => {
    if (isBlank(row)) return;
    const missing = [
      !row.title.trim() && "a title",
      !row.department && "a team",
      !row.contactId && "a contact",
    ].filter(Boolean);
    if (missing.length) errors[i + 1] = `Idea ${i + 1} needs ${missing.join(" and ")}.`;
  });
  return errors;
}

export function parsePasted(
  text: string,
  teams: string[],
  people: { id: string; full_name: string }[],
): IdeaRow[] {
  const find = <T,>(list: T[], name: string, key: (t: T) => string) =>
    list.find((t) => key(t).toLowerCase() === name.trim().toLowerCase());
  return text
    .split(/\r?\n/)
    .map((line) => line.split("\t").map((cell) => cell.trim()))
    .filter((cells) => cells.some(Boolean))
    .map(([title = "", problem = "", team = "", contact = ""]) => ({
      title,
      problem,
      department: find(teams, team, (t) => t) ?? "",
      contactId: find(people, contact, (p) => p.full_name)?.id ?? "",
    }));
}

export function toOpportunities(rows: IdeaRow[], event: string, date: string) {
  const note = [event.trim(), date].filter(Boolean).join(", ");
  return rows
    .filter((r) => !isBlank(r))
    .map((r) => ({
      title: r.title.trim(),
      description: r.problem.trim() || r.title.trim(),
      department: r.department,
      requester_id: r.contactId,
      source: "Hackathon",
      source_note: note || null,
      status_detail: "Added from an event - waiting for triage",
    }));
}
