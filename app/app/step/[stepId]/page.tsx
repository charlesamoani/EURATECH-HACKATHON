"use client";
import { use } from "react";
import Link from "next/link";
import { useMode, usePlan, useT } from "@/store/hooks";
import { StepCard, StepRow, StepScreen } from "@/components/StepViews";
import { WorkPlannerCard } from "@/components/WorkPlannerCard";
import { ShortStayCard } from "@/components/ShortStayCard";
import { ReportProblemCard } from "@/components/ReportProblem";
import { StatusPicker } from "@/components/StatusPicker";

export default function StepPage({ params }: { params: Promise<{ stepId: string }> }) {
  const { stepId } = use(params);
  const t = useT();
  const mode = useMode();
  const steps = usePlan();
  const index = steps.findIndex((s) => s.id === stepId);
  const step = steps[index];
  if (!step)
    return (
      <div className="py-16 text-center">
        <p className="text-lg text-graphite">{t("step.missing")}</p>
        <Link href="/app/path" className="mt-4 inline-block font-semibold text-encre hover:underline">
          {t("nav.path")}
        </Link>
      </div>
    );

  const extra =
    step.id === "w01-eligible" || step.id === "w06-alerts" ? <WorkPlannerCard /> : step.id === "l01-principle" ? <ShortStayCard /> : null;
  const prev = steps[index - 1];
  const next = steps[index + 1];

  return (
    <div className="space-y-6">
      {mode === "guided" ? (
        <StepScreen step={step} index={index} total={steps.length} />
      ) : mode === "standard" ? (
        <StepCard step={step} />
      ) : (
        <ul className="overflow-hidden rounded-[var(--radius-card)] border border-brume bg-white">
          <StepRow step={step} defaultOpen />
        </ul>
      )}
      {extra}
      {!step.infoOnly && <StatusPicker step={step} />}
      {step.origin !== "recovery" && step.status !== "done" && !step.infoOnly && (
        <div className="mx-auto max-w-xl">
          <ReportProblemCard presetStepId={step.id} />
        </div>
      )}
      <nav aria-label="Steps" className="mx-auto flex max-w-xl justify-between gap-3 text-sm font-semibold">
        {prev ? (
          <Link href={`/app/step/${prev.id}`} className="inline-flex min-h-11 items-center text-encre hover:underline">
            ← {t("step.of", { n: index, total: steps.length })}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/app/step/${next.id}`} className="inline-flex min-h-11 items-center text-encre hover:underline">
            {t("step.of", { n: index + 2, total: steps.length })} →
          </Link>
        )}
      </nav>
    </div>
  );
}
