import type { Step } from "@/lib/requests";

export function ProgressSteps({ steps }: { steps: Step[] }) {
  return (
    <ol className="flex w-full items-start" aria-label="Progress">
      {steps.map((step, i) => (
        <li key={step.label} className="flex flex-1 flex-col items-start gap-2 last:flex-none">
          <div className="flex w-full items-center">
            <span
              aria-hidden="true"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                step.state === "done"
                  ? "border-[#3A2658] bg-[#3A2658] text-white"
                  : step.state === "now"
                    ? "border-[#3A2658] bg-white text-[#3A2658]"
                    : "border-[#8A8A8A] bg-white"
              }`}
            >
              {step.state === "done" ? "✓" : step.state === "now" ? "●" : ""}
            </span>
            {i < steps.length - 1 && (
              <span aria-hidden="true" className={`h-0.5 flex-1 ${step.state === "done" ? "bg-[#3A2658]" : "bg-[#C4C4C4]"}`} />
            )}
          </div>
          <span className={`text-sm ${step.state === "todo" ? "text-[#5E5E5E]" : "font-semibold text-[#141414]"}`}>
            {step.label}
            <span className="sr-only">
              {step.state === "done" ? " (done)" : step.state === "now" ? " (current step)" : " (not yet)"}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}
