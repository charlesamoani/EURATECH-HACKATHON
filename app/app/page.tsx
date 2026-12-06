"use client";
import Link from "next/link";
import { ArrowRight, ScanSearch, Mail, X, Check } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { pickCopy, useMode, usePlan, useT } from "@/store/hooks";
import { nextStep, phaseProgress, upcomingDeadlines } from "@/lib/journey/plan";
import { Pictogram } from "@/components/Pictogram";
import { DueChip } from "@/components/Chips";
import { PhaseStamp, ProgressRing } from "@/components/Progress";
import { WordChip } from "@/components/Words";
import { StepRow } from "@/components/StepViews";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/journey/dates";
import { countryPacks, journeys } from "@/lib/content";
import { countryName } from "@/lib/countries";
import { StubView } from "@/components/StubView";
import { AskCard } from "@/components/AskCard";
import { InsightsPanel } from "@/components/Insights";
import { PathInThreeLines } from "@/components/WhyForYou";
import { PlanChangeCard, StatusSummary } from "@/components/PlanChangeCard";

function Pill({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn("min-h-11 rounded-full border-2 px-4 text-[15px] font-semibold", on ? "border-encre bg-encre text-white" : "border-brume bg-white text-nuit hover:border-encre-clair")}
    >
      {label}
    </button>
  );
}

function ProfilingCard() {
  const t = useT();
  const profile = useAppStore((s) => s.profile)!;
  const patch = useAppStore((s) => s.patchProfile);
  const dismiss = useAppStore((s) => s.dismissProfiling);
  const dismissed = useAppStore((s) => s.profilingDismissed);
  if (dismissed || profile.journey !== "student-arrival") return null;
  if (profile.housing && profile.isMeansTestedScholar !== undefined && profile.resources && profile.frenchLevel) return null;

  return (
    <section aria-labelledby="pp" className="anim-rise rounded-[var(--radius-card)] border border-brume bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 id="pp" className="font-display text-xl font-bold">
          {t("today.profile.title")}
        </h2>
        <button type="button" onClick={dismiss} className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-none hover:text-nuit">
          <X size={16} aria-hidden /> {t("today.profile.dismiss")}
        </button>
      </div>
      <div className="mt-4 space-y-4">
        <div>
          <p className="font-semibold text-nuit">{t("today.housing")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["tenant", "crous", "hosted"] as const).map((h) => (
              <Pill key={h} on={profile.housing === h} label={t(`today.housing.${h}`)} onClick={() => patch({ housing: h })} />
            ))}
          </div>
        </div>
        <div>
          <p className="font-semibold text-nuit">{t("today.scholar")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Pill on={profile.isMeansTestedScholar === true} label={t("today.yes")} onClick={() => patch({ isMeansTestedScholar: true })} />
            <Pill on={profile.isMeansTestedScholar === false} label={t("today.no")} onClick={() => patch({ isMeansTestedScholar: false })} />
            <Pill on={false} label={t("today.dontknow")} onClick={() => patch({ isMeansTestedScholar: undefined })} />
          </div>
        </div>
        <div>
          <p className="font-semibold text-nuit">{t("today.french")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["beginner", "intermediate", "fluent"] as const).map((f) => (
              <Pill key={f} on={profile.frenchLevel === f} label={t(`today.french.${f}`)} onClick={() => patch({ frenchLevel: f })} />
            ))}
          </div>
        </div>
        <div>
          <p className="font-semibold text-nuit">{t("today.resources")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["scholarship", "job", "sponsor", "own_funds"] as const).map((r) => (
              <Pill key={r} on={profile.resources === r} label={t(`today.res.${r}`)} onClick={() => patch({ resources: r })} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function TodayPage() {
  const t = useT();
  const mode = useMode();
  const profile = useAppStore((s) => s.profile)!;
  const steps = usePlan();
  const journey = journeys[profile.journey];
  if (journey.depth === "stub") return <StubView />;

  const next = nextStep(steps);
  const deadlines = upcomingDeadlines(steps, 3);
  const phases = phaseProgress(steps);
  const doneCount = steps.filter((s) => s.status === "done").length;
  const country = countryName(profile.nationality, profile.language);

  if (mode === "expert") {
    return (
      <div className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold">{t("today.title")}</h1>
            <p className="mt-1 text-graphite">{t("path.progress", { done: doneCount, total: steps.length })}</p>
          </div>
          <ProgressRing value={doneCount} total={steps.length} size={56} stroke={6} />
        </header>
        <PlanChangeCard />
        <StatusSummary statuses={steps.map((s) => s.status)} />
        <ul className="overflow-hidden rounded-[var(--radius-card)] border border-brume bg-white">
          {steps.map((s) => (
            <StepRow key={s.id} step={s} defaultOpen={s.id === next?.id} />
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-encre">{pickCopy(journey.title, mode)}</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold sm:text-4xl">{t("today.title")}</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-right text-sm text-graphite">{t("path.progress", { done: doneCount, total: steps.length })}</span>
          <ProgressRing value={doneCount} total={steps.length} size={56} stroke={6} />
        </div>
      </header>

      <PlanChangeCard />
      <StatusSummary statuses={steps.map((s) => s.status)} />

      {/* Next step: the one large element */}
      {next ? (
        <section aria-labelledby="next-title" className="guilloche relative overflow-hidden rounded-2xl bg-nuit text-white shadow-[0_30px_60px_-30px_rgba(14,16,51,.7)]">
          <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-8">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-encre-clair">{t("today.next")}</span>
                <DueChip dueDate={next.dueDate} urgency={next.urgency} />
              </div>
              <h2 id="next-title" className="mt-4 font-display text-3xl font-extrabold leading-tight text-white sm:text-[2.6rem]">
                {pickCopy(next.title, mode)}
              </h2>
              <p className="mt-3 max-w-xl text-lg text-white/80">{pickCopy(next.why, mode)}</p>
              {next.dueDate && <p className="mt-3 text-sm font-semibold text-encre-clair">{formatDate(next.dueDate)}</p>}
              <div className="mt-6 flex flex-wrap gap-2">
                <Link href={`/app/step/${next.id}`} className={buttonVariants({ variant: "dark", size: "lg" })}>
                  {t("today.start")} <ArrowRight size={18} aria-hidden />
                </Link>
                {next.packId && (
                  <Link href={`/app/check/${next.packId}`} className={buttonVariants({ variant: "outlineDark", size: "lg" })}>
                    <ScanSearch size={18} aria-hidden /> {t("today.check")}
                  </Link>
                )}
              </div>
            </div>
            <div className="hidden place-items-center sm:grid">
              <div className="grid size-40 place-items-center rounded-full bg-white shadow-[0_0_0_10px_rgba(169,174,255,.15)]">
                <Pictogram name={next.icon} size={96} />
              </div>
            </div>
          </div>
        </section>
      ) : (
        <p className="rounded-[var(--radius-card)] border border-brume bg-white p-6 text-lg text-graphite">{t("today.empty")}</p>
      )}

      <PathInThreeLines />

      <InsightsPanel />

      <ProfilingCard />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Deadlines */}
        <section aria-labelledby="dl" className="rounded-[var(--radius-card)] border border-brume bg-white p-5 lg:col-span-3">
          <h2 id="dl" className="font-display text-xl font-bold">
            {t("today.deadlines")}
          </h2>
          {deadlines.length ? (
            <ul className="mt-3 divide-y divide-brume">
              {deadlines.map((d) => (
                <li key={d.id}>
                  <Link href={`/app/step/${d.id}`} className="-mx-2 flex min-h-14 items-center gap-3 rounded-lg px-2 py-2 hover:bg-papier">
                    <Pictogram name={d.icon} size={32} className="shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-nuit">{pickCopy(d.title, mode)}</span>
                      <span className="text-sm text-graphite">{formatDate(d.dueDate!)}</span>
                    </span>
                    <DueChip dueDate={d.dueDate} urgency={d.urgency} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-graphite">{t("today.empty")}</p>
          )}
        </section>

        {/* Bring this */}
        <section aria-labelledby="bring" className="rounded-[var(--radius-card)] border border-brume bg-white p-5 lg:col-span-2">
          <h2 id="bring" className="font-display text-xl font-bold">
            {t("today.bring")}
          </h2>
          {next?.bring.length ? (
            <ul className="mt-3 space-y-2">
              {next.bring.map((b) => (
                <li key={b.label} className="flex items-center gap-3 text-nuit">
                  <span className="grid size-6 place-items-center rounded-md bg-papier text-encre">
                    <Check size={14} strokeWidth={3} aria-hidden />
                  </span>
                  {b.label}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-graphite">—</p>
          )}
        </section>
      </div>

      {/* Stamps */}
      <section aria-labelledby="stamps" className="rounded-[var(--radius-card)] border border-brume bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 id="stamps" className="font-display text-xl font-bold">
            {t("today.stamps")}
          </h2>
          <Link href="/app/path" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-encre hover:underline">
            {t("nav.path")} <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-6 sm:grid-cols-4">
          {phases.filter((p) => p.total > 0).map((p) => (
            <PhaseStamp key={p.phase} {...p} />
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Words for this step */}
        <section aria-labelledby="w" className="rounded-[var(--radius-card)] border border-brume bg-white p-5">
          <h2 id="w" className="font-display text-xl font-bold">
            {t("today.words")}
          </h2>
          {next?.words.length ? (
            <div className="mt-3 flex flex-wrap gap-1">
              {next.words.slice(0, 3).map((w) => (
                <WordChip key={w} termId={w} />
              ))}
            </div>
          ) : (
            <p className="mt-3 text-graphite">—</p>
          )}
          <Link href="/app/words" className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-encre hover:underline">
            {countryPacks[profile.nationality] ? t("words.closest", { country }) : t("nav.words")} <ArrowRight size={14} aria-hidden />
          </Link>
        </section>

        <AskCard />

        <Link href="/app/map" className="group flex items-center gap-4 rounded-[var(--radius-card)] border border-brume bg-white p-5 hover:border-encre-clair">
          <Pictogram name="building" size={44} />
          <span className="flex-1">
            <span className="block font-display text-lg font-bold text-nuit">{t("map.title")}</span>
            <span className="text-sm text-graphite">{t("map.sub")}</span>
          </span>
          <ArrowRight size={18} className="text-encre transition-transform group-hover:translate-x-1" aria-hidden />
        </Link>

        <Link href="/app/services" className="group flex items-center gap-4 rounded-[var(--radius-card)] border border-brume bg-white p-5 hover:border-encre-clair">
          <Pictogram name="people" size={44} />
          <span className="flex-1">
            <span className="block font-display text-lg font-bold text-nuit">{t("services.title")}</span>
            <span className="text-sm text-graphite">{t("services.sub")}</span>
          </span>
          <ArrowRight size={18} className="text-encre transition-transform group-hover:translate-x-1" aria-hidden />
        </Link>

        {profile.journey !== "refugee-first-steps" && (
          <section aria-labelledby="tools" className="grid gap-3">
            <h2 id="tools" className="sr-only">
              {t("today.tools")}
            </h2>
            <Link href="/app/check/student_permit_renewal_lille" className="group flex items-center gap-4 rounded-[var(--radius-card)] border border-brume bg-white p-5 hover:border-encre-clair">
              <Pictogram name="folder" size={44} />
              <span className="flex-1">
                <span className="block font-display text-lg font-bold text-nuit">{t("check.title")}</span>
                <span className="text-sm text-graphite">{t("landing.row3.d")}</span>
              </span>
              <ArrowRight size={18} className="text-encre transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
            <Link href="/app/letter" className="group flex items-center gap-4 rounded-[var(--radius-card)] border border-brume bg-white p-5 hover:border-encre-clair">
              <Pictogram name="mail" size={44} />
              <span className="flex-1">
                <span className="block font-display text-lg font-bold text-nuit">{t("letter.title")}</span>
                <span className="text-sm text-graphite">{t("letter.sub")}</span>
              </span>
              <Mail size={18} className="hidden" aria-hidden />
              <ArrowRight size={18} className="text-encre transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </section>
        )}
      </div>
    </div>
  );
}
