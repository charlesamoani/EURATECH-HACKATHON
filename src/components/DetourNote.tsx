"use client";
import Link from "next/link";
import { ArrowRight, Route } from "lucide-react";
import type { PlanStep } from "@/lib/contracts";
import { pickCopy, useMode, usePlan, useT } from "@/store/hooks";
import { useAppStore } from "@/store/useAppStore";

/** Shown on a detour step (why it exists) and on a paused step (what to do first). */
export function DetourNote({ step }: { step: PlanStep }) {
  const t = useT();
  const mode = useMode();
  const steps = usePlan();
  const removeIssue = useAppStore((s) => s.removeIssue);
  if (step.origin === "recovery" && step.recoveryFor) {
    const stalled = steps.find((s) => s.id === step.recoveryFor!.stepId);
    return (
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-or/40 bg-or/10 px-3.5 py-2.5 text-[15px] text-nuit">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-or px-2.5 py-0.5 text-[12px] font-extrabold uppercase tracking-wide text-nuit">
          <Route size={13} aria-hidden /> {t("detour.label")}
        </span>
        <span>{t("detour.for", { step: stalled ? pickCopy(stalled.title, mode) : "" })}</span>
        <button
          type="button"
          onClick={() => removeIssue(step.recoveryFor!.issueId)}
          className="ml-auto min-h-9 text-[13px] font-semibold text-graphite underline-offset-2 hover:underline"
        >
          {t("detour.remove")}
        </button>
      </div>
    );
  }
  if (step.pausedBy) {
    const next = steps.find((s) => s.recoveryFor?.issueId === step.pausedBy && s.status !== "done");
    return (
      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-or/40 bg-or/10 px-3.5 py-2.5 text-[15px] text-nuit">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-or px-2.5 py-0.5 text-[12px] font-extrabold uppercase tracking-wide text-nuit">
          <Route size={13} aria-hidden /> {t("path.status.paused")}
        </span>
        <span>{t("detour.paused")}</span>
        {next && (
          <Link href={`/app/step/${next.id}`} className="ml-auto inline-flex min-h-9 items-center gap-1 font-semibold text-encre hover:underline">
            {t("detour.open")} <ArrowRight size={14} aria-hidden />
          </Link>
        )}
      </div>
    );
  }
  return null;
}
