"use client";
import Link from "next/link";
import { Check, Lock, ArrowRight } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { pickCopy, useMode, usePlan, useT } from "@/store/hooks";
import { nextStep, PHASES, phaseProgress } from "@/lib/journey/plan";
import { Pictogram } from "@/components/Pictogram";
import { DueChip } from "@/components/Chips";
import { PhaseStamp, ProgressRing } from "@/components/Progress";
import { StepRow } from "@/components/StepViews";
import { cn } from "@/lib/cn";
import { journeys } from "@/lib/content";
import { StubView } from "@/components/StubView";

export default function PathPage() {
  const t = useT();
  const mode = useMode();
  const profile = useAppStore((s) => s.profile)!;
  const steps = usePlan();
  if (journeys[profile.journey].depth === "stub") return <StubView />;
  const current = nextStep(steps);
  const done = steps.filter((s) => s.status === "done").length;
  const progress = phaseProgress(steps);
  const titleOf = (id: string) => {
    const s = steps.find((x) => x.id === id);
    return s ? pickCopy(s.title, mode) : id;
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center gap-5 rounded-2xl border border-brume bg-white p-5 sm:p-6">
        <ProgressRing value={done} total={steps.length} size={84} stroke={8} />
        <div>
          <h1 className="font-display text-3xl font-extrabold">{pickCopy(journeys[profile.journey].title, mode)}</h1>
          <p className="mt-1 text-lg text-graphite">{t("path.progress", { done, total: steps.length })}</p>
        </div>
      </header>

      {mode === "expert" ? (
        <ul className="overflow-hidden rounded-[var(--radius-card)] border border-brume bg-white">
          {steps.map((s) => (
            <StepRow key={s.id} step={s} />
          ))}
        </ul>
      ) : (
        PHASES.map((phase, pi) => {
          const inPhase = steps.filter((s) => s.phase === phase);
          if (!inPhase.length) return null;
          const p = progress.find((x) => x.phase === phase)!;
          return (
            <section key={phase} aria-labelledby={`ph-${phase}`} className="relative overflow-hidden rounded-2xl border border-brume bg-white">
              {/* passport page header */}
              <div className="paper-grid flex items-center justify-between gap-4 border-b border-dashed border-brume bg-papier/70 px-5 py-4 sm:px-7">
                <div>
                  <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-encre">Page {pi + 1}</p>
                  <h2 id={`ph-${phase}`} className="font-display text-2xl font-extrabold">
                    {t(`phase.${phase}`)}
                  </h2>
                </div>
                <PhaseStamp phase={phase} done={p.done} total={p.total} complete={p.complete} size={64} />
              </div>
              <ol className="relative px-5 py-5 sm:px-7">
                <span aria-hidden className="absolute bottom-8 left-[2.6rem] top-8 w-0.5 bg-brume sm:left-[3.1rem]" />
                {inPhase.map((s) => {
                  const isDone = s.status === "done";
                  const isCurrent = s.id === current?.id;
                  return (
                    <li key={s.id} className="relative">
                      <Link
                        href={`/app/step/${s.id}`}
                        className={cn(
                          "group relative flex items-center gap-4 rounded-xl p-2.5 transition-colors hover:bg-papier",
                          isCurrent && "bg-brume/50 ring-2 ring-encre",
                        )}
                        aria-current={isCurrent ? "step" : undefined}
                      >
                        <span
                          className={cn(
                            "relative z-10 grid size-12 shrink-0 place-items-center rounded-full border-2 bg-white",
                            isDone ? "-rotate-6 border-encre bg-encre text-white" : isCurrent ? "border-encre" : "border-brume",
                          )}
                        >
                          {isDone ? <Check size={22} strokeWidth={3.5} aria-hidden /> : <Pictogram name={s.icon} size={30} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cn("block font-semibold text-nuit", mode === "guided" ? "text-lg" : "text-base", isDone && "text-none line-through decoration-2")}>
                            {pickCopy(s.title, mode)}
                          </span>
                          {s.needsFirst.length > 0 && !isDone && (
                            <span className="mt-0.5 flex items-center gap-1 text-[13px] text-graphite">
                              <Lock size={12} aria-hidden /> {t("path.needs")} {s.needsFirst.map(titleOf).join(", ")}
                            </span>
                          )}
                        </span>
                        {!isDone && <DueChip dueDate={s.dueDate} urgency={s.urgency} className="hidden sm:inline-flex" />}
                        <ArrowRight size={18} className="shrink-0 text-none transition-transform group-hover:translate-x-1 group-hover:text-encre" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })
      )}
    </div>
  );
}
