"use client";
import { useAppStore } from "@/store/useAppStore";
import { pickCopy, useMode, usePlan, useT } from "@/store/hooks";
import { StepRow } from "@/components/StepViews";
import { journeys } from "@/lib/content";
import { StubView } from "@/components/StubView";
import { ReportProblemCard } from "@/components/ReportProblem";
import { InsightsPanel } from "@/components/Insights";
import { PathInThreeLines } from "@/components/WhyForYou";
import { ProfilingCard } from "@/components/ProfilingCard";
import { Info } from "lucide-react";
import { translationHidden } from "@/lib/countryDocs";
import { countryName } from "@/lib/countries";

/** The whole path: every step in order, why it is on your path, and what Cachet noticed. */
export default function PathPage() {
  const t = useT();
  const mode = useMode();
  const profile = useAppStore((s) => s.profile)!;
  const steps = usePlan();
  if (journeys[profile.journey].depth === "stub") return <StubView />;
  const done = steps.filter((s) => s.status === "done").length;
  const noTranslation = translationHidden(profile, journeys[profile.journey]);

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-8">
        <header>
          <h1 className="text-[36px] leading-[1.02] tracking-[-0.03em] sm:text-[44px]">{pickCopy(journeys[profile.journey].title, mode)}</h1>
          <p className="mt-2 text-ink-soft">{t("path.progress", { done, total: steps.length })}</p>
        </header>

        {noTranslation && (
          <p className="flex items-start gap-2 text-[16px] text-ink-soft" data-testid="hidden-translate">
            <Info size={18} className="mt-1 shrink-0 text-encre" aria-hidden />
            <span>
              {t("path.hidden.translate", { country: countryName(noTranslation.country, profile.language), cta: t("report.cta") })}
              {noTranslation.confidence === "toVerify" && <> {t("path.hidden.toverify")}</>}
            </span>
          </p>
        )}

        <PathInThreeLines />

        <ul className="overflow-hidden rounded-md border border-rule bg-sheet">
          {steps.map((s) => (
            <StepRow key={s.id} step={s} />
          ))}
        </ul>

        <ProfilingCard />
      </div>

      <aside aria-label={t("path.more")} className="space-y-6 lg:sticky lg:top-24 lg:self-start">
        <InsightsPanel />
        <ReportProblemCard />
      </aside>
    </div>
  );
}
