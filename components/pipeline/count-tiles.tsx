import { isOverdue, type PipelineRequest } from "@/lib/pipeline";

export function CountTiles({ requests, now }: { requests: PipelineRequest[]; now: number }) {
  const tiles = [
    { label: "Waiting 14+ days", value: requests.filter((r) => isOverdue(r, now)).length, alert: true },
    { label: "Personal or financial data", value: requests.filter((r) => r.personal_data).length },
    { label: "Possible duplicates", value: requests.filter((r) => r.possible_duplicate).length },
    { label: "In review", value: requests.filter((r) => r.stage === "Review").length },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {tiles.map((t) => (
        <div
          key={t.label}
          className={`rounded-lg border p-4 ${t.alert && t.value > 0 ? "border-[#DA1007] bg-[#FDE7E6]" : "border-[#D9D9D9] bg-white"}`}
        >
          <dt className="text-sm text-[#5E5E5E]">{t.label}</dt>
          <dd className={`text-3xl font-bold ${t.alert && t.value > 0 ? "text-[#A30C05]" : "text-[#3A2658]"}`}>{t.value}</dd>
        </div>
      ))}
    </dl>
  );
}
