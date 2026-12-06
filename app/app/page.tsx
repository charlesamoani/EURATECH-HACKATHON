"use client";
import Link from "next/link";
import { ArrowRight, CalendarClock, ChevronDown, ChevronRight } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { pickCopy, useLang, useMode, usePlan, useT } from "@/store/hooks";
import { comingUp, nextStep } from "@/lib/journey/plan";
import { formatLongDate } from "@/lib/journey/dates";
import { journeys } from "@/lib/content";
import { DueChip } from "@/components/Chips";
import { StepRow } from "@/components/StepViews";
import { StubView } from "@/components/StubView";
import { ButtonLink, ProgressRing } from "@/components/ui";

/**
 * Today answers one question: what do I do now?
 * One dark card with the next step, its deadline and one Start button; then at most
 * three steps coming up; then every step, folded away.
 */
export default function TodayPage() {
  const t = useT();
  const mode = useMode();
  const lang = useLang();
  const profile = useAppStore((s) => s.profile)!;
  const steps = usePlan();
  const journey = journeys[profile.journey];
  if (journey.depth === "stub") return <StubView />;

  const next = nextStep(steps);
  const soon = comingUp(steps, 3);
  const done = steps.filter((s) => s.status === "done").length;
  const progress = t("ui.progress", { done, total: steps.length });

  return (
    <div className="mx-auto max-w-3xl space-y-12">
      <h1 className="text-[36px] leading-[1.02] tracking-[-0.03em] sm:text-[44px]">{t("today.q")}</h1>

      {next ? (
        <section aria-labelledby="next-title" className="rounded-md bg-ink p-6 text-white shadow-sheet sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <p className="pt-1 text-[16px] font-semibold text-on-dark-soft">{t("today.next")}</p>
            <ProgressRing value={done} total={steps.length} size={60} onDark label={progress} />
          </div>
          <h2 id="next-title" className="mt-1 text-[30px] leading-[1.08] tracking-[-0.02em] text-white sm:text-[40px]">
            {pickCopy(next.title, mode)}
          </h2>
          <p className="mt-3 max-w-[60ch] text-on-dark-soft">{pickCopy(next.why, mode)}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="inline-flex items-center gap-2 text-[18px] font-bold text-white">
              <CalendarClock size={20} aria-hidden className="text-on-dark-soft" />
              {next.dueDate ? t("today.due", { date: formatLongDate(next.dueDate, lang) }) : t("today.nodate")}
            </p>
            <DueChip dueDate={next.dueDate} urgency={next.urgency} />
          </div>
          <ButtonLink href={`/app/step/${next.id}`} variant="onDark" className="mt-7 w-full sm:w-auto">
            {t("today.start")} <ArrowRight size={20} aria-hidden />
          </ButtonLink>
        </section>
      ) : (
        <section className="rounded-md bg-ink p-6 text-white sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <p className="max-w-[52ch] text-[18px] text-on-dark-soft">{t("today.alldone")}</p>
            <ProgressRing value={done} total={steps.length} size={60} onDark label={progress} />
          </div>
        </section>
      )}

      <section aria-labelledby="coming">
        <h2 id="coming" className="text-[28px] tracking-[-0.02em]">
          {t("today.coming")}
        </h2>
        {soon.length ? (
          <ol className="mt-4 border-t border-rule">
            {soon.map((s) => (
              <li key={s.id} className="border-b border-rule">
                <Link href={`/app/step/${s.id}`} className="group flex min-h-16 items-center gap-4 py-3 hover:bg-sheet">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink group-hover:text-encre">{pickCopy(s.title, mode)}</span>
                    <span className="block text-[15px] text-ink-mute">
                      {s.dueDate ? t("today.due", { date: formatLongDate(s.dueDate, lang) }) : t("today.nodate")}
                    </span>
                  </span>
                  <DueChip dueDate={s.dueDate} urgency={s.urgency} className="hidden sm:inline-flex" />
                  <ChevronRight size={20} aria-hidden className="shrink-0 text-ink-mute group-hover:text-encre" />
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 text-ink-mute">{t("today.coming.none")}</p>
        )}
      </section>

      <details className="group rounded-md border border-rule bg-sheet" open={mode === "expert" ? true : undefined}>
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 font-display text-[22px] font-extrabold text-ink [&::-webkit-details-marker]:hidden">
          {t("today.all", { n: steps.length })}
          <ChevronDown size={22} aria-hidden className="shrink-0 text-ink-mute transition-transform group-open:rotate-180" />
        </summary>
        <ul className="border-t border-rule">
          {steps.map((s) => (
            <StepRow key={s.id} step={s} />
          ))}
        </ul>
      </details>
    </div>
  );
}
