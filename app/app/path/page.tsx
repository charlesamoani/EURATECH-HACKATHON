"use client";
import { useAppStore } from "@/store/useAppStore";
import { pickCopy, useMode, usePlan, useT } from "@/store/hooks";
import { StepRow } from "@/components/StepViews";
import { journeys } from "@/lib/content";
import { StubView } from "@/components/StubView";
import { Roadmap } from "@/components/game/Roadmap";
import { LevelCard, QuestCard, StreakCard, Toolbox } from "@/components/game/Panels";
import { ProgressRing } from "@/components/Progress";
import { ReportProblemCard } from "@/components/ReportProblem";

export default function PathPage() {
  const t = useT();
  const mode = useMode();
  const profile = useAppStore((s) => s.profile)!;
  const steps = usePlan();
  if (journeys[profile.journey].depth === "stub") return <StubView />;
  const done = steps.filter((s) => s.status === "done").length;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-8">
        <header className="flex items-center gap-4">
          <ProgressRing value={done} total={steps.length} size={68} stroke={7} />
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{pickCopy(journeys[profile.journey].title, mode)}</h1>
            <p className="mt-1 text-graphite">{t("path.progress", { done, total: steps.length })}</p>
          </div>
        </header>

        <div className="lg:hidden">
          <LevelCard />
        </div>

        {mode === "expert" ? (
          <ul className="overflow-hidden rounded-[var(--radius-card)] border border-brume bg-white">
            {steps.map((s) => (
              <StepRow key={s.id} step={s} />
            ))}
          </ul>
        ) : (
          <Roadmap steps={steps} />
        )}
      </div>

      <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
        <div className="hidden lg:block">
          <LevelCard />
        </div>
        <ReportProblemCard />
        <QuestCard />
        <StreakCard />
        <Toolbox />
      </aside>
    </div>
  );
}
