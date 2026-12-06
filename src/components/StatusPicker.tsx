"use client";
import type { PlanStep, StepStatus } from "@/lib/contracts";
import { useAppStore } from "@/store/useAppStore";
import { useT } from "@/store/hooks";
import { cn } from "@/lib/cn";

/** The five statuses a person can set. "checked" is set by the document check, not by hand. */
export const PICKABLE: StepStatus[] = ["todo", "in_progress", "done", "blocked", "needs_review"];

export function StatusPicker({ step }: { step: PlanStep }) {
  const t = useT();
  const setStepStatus = useAppStore((s) => s.setStepStatus);
  return (
    <fieldset className="mx-auto max-w-xl rounded-[var(--radius-card)] border border-brume bg-white p-4">
      <legend className="px-1 text-sm font-bold uppercase tracking-wide text-none">{t("task.status.label")}</legend>
      <div role="radiogroup" aria-label={t("task.status.label")} className="flex flex-wrap gap-2">
        {PICKABLE.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={step.status === s}
            onClick={() => setStepStatus(step.id, s)}
            className={cn(
              "min-h-11 rounded-full border-2 px-4 text-[15px] font-semibold",
              step.status === s ? "border-encre bg-encre text-white" : "border-brume text-nuit hover:border-encre-clair",
            )}
          >
            {t(`task.status.${s}`)}
          </button>
        ))}
      </div>
      {step.status === "checked" && <p className="mt-2 text-sm text-graphite">{t("task.status.checked.note")}</p>}
    </fieldset>
  );
}
