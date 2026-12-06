"use client";
/**
 * One content set, three presenters. Components choose copy by uiMode with the
 * fallback chain expert -> standard -> guided. Never fork pages per mode.
 */
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, ChevronDown, ChevronRight, Clock, ExternalLink, MapPin, RotateCcw, ScanSearch, Undo2, Info, Lock } from "lucide-react";
import type { PlanStep, StepStatus } from "@/lib/contracts";
import { useAppStore } from "@/store/useAppStore";
import { pickCopy, pickList, useLang, useMode, usePlan, useT } from "@/store/hooks";
import { DetourNote } from "./DetourNote";
import { WhyForYou } from "./WhyForYou";
import { Pictogram } from "./Pictogram";
import { DueChip, SourceChip } from "./Chips";
import { WordChip } from "./Words";
import { ReadAloudButton } from "./ReadAloudButton";
import { buttonVariants } from "./ui/button";
import { cn } from "@/lib/cn";
import { formatDate, formatLongDate } from "@/lib/journey/dates";
import { LinkedText, linkAll } from "./TermLink";

function useNeedsTitles(ids: string[], mode: "guided" | "standard" | "expert"): string {
  const steps = usePlan();
  return ids.map((id) => { const s = steps.find((x) => x.id === id); return s ? pickCopy(s.title, mode) : id; }).join(", ");
}

function useStatus(step: PlanStep) {
  const setStepStatus = useAppStore((s) => s.setStepStatus);
  const [justDone, setJustDone] = useState(false);
  const toggle = () => {
    const next: StepStatus = step.status === "done" ? "todo" : "done";
    setStepStatus(step.id, next);
    setJustDone(next === "done");
  };
  return { done: step.status === "done", toggle, justDone };
}

function FactsBlock({ step, compact }: { step: PlanStep; compact?: boolean }) {
  const t = useT();
  if (!step.factsToShow.length) return null;
  return (
    <div className="space-y-2">
      {step.factsToShow.map((f) => (
        <div key={f.id} className="flex flex-col gap-1.5">
          {!compact && <p className="text-[15px] text-ink-soft">{f.statement}</p>}
          {f.showFigure || f.confidence !== "toVerify" ? (
            <SourceChip fact={f} compact={compact} />
          ) : (
            <a
              href={f.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-dashed border-rule bg-white px-2.5 py-1.5 text-[13px] font-semibold text-encre hover:border-field-line"
            >
              <Info size={14} aria-hidden /> {t("source.nofigure")} <ExternalLink size={12} aria-hidden />
            </a>
          )}
        </div>
      ))}
    </div>
  );
}

function StatusLine({ step }: { step: PlanStep }) {
  const t = useT();
  if (step.status === "checked")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-sm bg-ok-bg px-2.5 py-1 text-[13px] font-bold text-ok">
        <ScanSearch size={13} strokeWidth={3} aria-hidden /> {t("verdict.GREEN")}
      </span>
    );
  if (step.status === "in_progress")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-sm bg-grid-line px-2.5 py-1 text-[13px] font-bold text-encre">
        <RotateCcw size={13} strokeWidth={3} aria-hidden /> In progress
      </span>
    );
  return null;
}

function PrimaryActions({ step, labels }: { step: PlanStep; labels: { open: string; done: string } }) {
  const t = useT();
  const { done, toggle, justDone } = useStatus(step);
  return (
    <div className="flex flex-wrap gap-2">
      {step.where.url && (
        <a href={step.where.url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "secondary" })}>
          {labels.open} <ExternalLink size={16} aria-hidden />
        </a>
      )}
      {step.linkJourney && (
        <Link href="/app/me#journey" className={buttonVariants({ variant: "secondary" })}>
          {t("step.openjourney")} <ArrowRight size={16} aria-hidden />
        </Link>
      )}
      {step.packId && (
        <Link href={`/app/check/${step.packId}`} className={buttonVariants({ variant: "secondary" })}>
          <ScanSearch size={18} aria-hidden /> {t("step.checkdocs")}
        </Link>
      )}
      <button
        type="button"
        onClick={toggle}
        aria-pressed={done}
        className={cn(buttonVariants({ variant: done ? "secondary" : "primary" }), justDone && "")}
      >
        {done ? <Undo2 size={16} aria-hidden /> : <Check size={18} strokeWidth={3} aria-hidden />}
        {done ? t("step.undo") : labels.done}
      </button>
    </div>
  );
}

/* ---------------- Guided: one step per screen ---------------- */

export function StepScreen({ step, index, total }: { step: PlanStep; index: number; total: number }) {
  const t = useT();
  const mode = "guided";
  const title = pickCopy(step.title, mode);
  const why = pickCopy(step.why, mode);
  const how = pickList(step.how, mode);
  const [showHow, setShowHow] = useState(false);
  const [more, setMore] = useState(false);
  const { done, toggle, justDone } = useStatus(step);
  const speech = [title, why, ...how.map((h, i) => `${i + 1}. ${h}`)].join(". ");
  const needs = useNeedsTitles(step.needsFirst, mode);
  const [whyLinks, ...howLinks] = linkAll([why, ...how]);

  return (
    <article className="mx-auto max-w-xl">
      <div className="flex items-center justify-between text-sm font-semibold text-ink-soft">
        <Link href="/app/path" className="inline-flex min-h-11 items-center gap-1 text-encre hover:underline">
          ← {t("nav.path")}
        </Link>
        <span>{t("step.of", { n: index + 1, total })}</span>
      </div>

      <div className="mt-4 overflow-hidden rounded-[var(--radius-card)] border border-rule bg-white">
        <div className="form-grid relative grid place-items-center bg-paper py-8">
          <div className={cn("rounded-3xl bg-white p-3 shadow-[0_12px_40px_-20px_rgba(14,16,51,.4)]", done && "")}>
            <Pictogram name={step.icon} size={112} />
          </div>
          {done && (
            <span className="stamp anim-stamp absolute right-5 top-5 text-sm text-ok" aria-label="Done">
              ✓ DONE
            </span>
          )}
          {step.dueDate && (
            <div className="absolute left-4 top-4">
              <DueChip dueDate={step.dueDate} urgency={step.urgency} />
            </div>
          )}
        </div>
        <div className="p-6 sm:p-8">
          <h1 className="font-display text-[1.9rem] font-extrabold leading-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 text-xl leading-relaxed text-ink-soft">
            <LinkedText segs={whyLinks} />
          </p>
          <DetourNote step={step} />
          {step.words.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1">
              {step.words.map((w) => (
                <WordChip key={w} termId={w} />
              ))}
            </div>
          )}
          {step.needsFirst.length > 0 && (
            <p className="mt-4 flex items-center gap-2 rounded-lg bg-paper px-3 py-2 text-[15px] text-ink-soft">
              <Lock size={16} className="text-encre" aria-hidden /> {t("path.needs")} {needs}
            </p>
          )}

          <ol className="mt-6 space-y-3">
            {how.map((h, i) => (
              <li key={i} className="flex items-center gap-4 rounded-[var(--radius-card)] bg-paper p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-sm bg-encre font-display text-lg font-extrabold text-white">{i + 1}</span>
                <span className="text-lg font-semibold text-ink">
                  <LinkedText segs={howLinks[i]} />
                </span>
              </li>
            ))}
          </ol>

          {showHow && (
            <div className="anim-rise mt-5 space-y-3 rounded-[var(--radius-card)] border border-rule p-4">
              <p className="flex items-center gap-2 font-semibold text-ink">
                <MapPin size={18} className="text-encre" aria-hidden /> {step.where.label}
              </p>
              {step.bring.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {step.bring.map((b) => (
                    <li key={b.label} className="rounded-sm bg-paper px-3 py-1 text-[15px] text-ink">
                      {b.label}
                    </li>
                  ))}
                </ul>
              )}
              {step.where.url && (
                <a href={step.where.url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "secondary" })}>
                  {t("step.open")} <ExternalLink size={16} aria-hidden />
                </a>
              )}
            </div>
          )}

          <WhyForYou step={step} className="mt-5" />

          {step.factsToShow.length > 0 && (
            <div className="mt-5">
              <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="inline-flex min-h-11 items-center gap-1 font-semibold text-encre">
                {t("step.more")} <ChevronDown size={18} className={cn("transition-transform", more && "rotate-180")} aria-hidden />
              </button>
              {more && (
                <div className="anim-rise mt-2">
                  <FactsBlock step={step} />
                </div>
              )}
            </div>
          )}

          <div className="mt-7 grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={() => setShowHow(!showHow)} aria-expanded={showHow} className={buttonVariants({ variant: "secondary", size: "lg" })}>
              {t("step.showme")}
            </button>
            <ReadAloudButton text={speech} className="min-h-13" />
            {step.packId && (
              <Link href={`/app/check/${step.packId}`} className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "sm:col-span-2")}>
                <ScanSearch size={18} aria-hidden /> {t("step.checkdocs")}
              </Link>
            )}
            <button
              type="button"
              onClick={toggle}
              aria-pressed={done}
              className={cn(buttonVariants({ variant: done ? "secondary" : "primary", size: "lg" }), "sm:col-span-2", justDone && "")}
            >
              {done ? <Undo2 size={18} aria-hidden /> : <Check size={20} strokeWidth={3} aria-hidden />}
              {done ? t("step.undo") : t("step.done")}
            </button>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-sm text-ink-mute">{t("step.closest")}</p>
    </article>
  );
}

/* ---------------- Standard: a card ---------------- */

export function StepCard({ step, headingLevel = 1 }: { step: PlanStep; headingLevel?: 1 | 2 }) {
  const t = useT();
  const mode = "standard";
  const H = headingLevel === 1 ? "h1" : "h2";
  const how = pickList(step.how, mode);
  const [whyLinks, ...howLinks] = linkAll([pickCopy(step.why, mode), ...how]);
  return (
    <article className="overflow-hidden rounded-[var(--radius-card)] border border-rule bg-white">
      <div className="flex items-start gap-4 p-5 sm:p-7">
        <div className="hidden shrink-0 rounded-2xl bg-paper p-2.5 sm:block">
          <Pictogram name={step.icon} size={56} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <DueChip dueDate={step.dueDate} urgency={step.urgency} />
            <StatusLine step={step} />
            {step.minutes && (
              <span className="inline-flex items-center gap-1 rounded-sm bg-paper px-2.5 py-1 text-[13px] font-semibold text-ink-soft">
                <Clock size={13} aria-hidden /> {t("step.minutes", { n: step.minutes })}
              </span>
            )}
            {step.infoOnly && <span className="rounded-sm bg-paper px-2.5 py-1 text-[13px] font-semibold text-ink-soft">{t("step.infoonly")}</span>}
          </div>
          <H className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-3xl">{pickCopy(step.title, mode)}</H>
          <p className="mt-2 text-[17px] leading-relaxed text-ink-soft">
            <LinkedText segs={whyLinks} />
          </p>
          <DetourNote step={step} />
          <WhyForYou step={step} className="mt-4" />
          {step.dueDate && step.windowEnd && (
            <p className="mt-2 text-[15px] font-semibold text-ink">
              {formatDate(step.dueDate)} → {formatDate(step.windowEnd)}
            </p>
          )}
          {step.words.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1">
              {step.words.map((w) => (
                <WordChip key={w} termId={w} />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-px border-t border-rule bg-grid-line sm:grid-cols-2">
        <section className="bg-white p-5 sm:p-7">
          <h3 className="text-sm font-bold text-ink-mute">{t("step.how")}</h3>
          <ol className="mt-3 space-y-2.5">
            {how.map((h, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-sm bg-grid-line text-[13px] font-bold text-encre">{i + 1}</span>
                <span className="text-[16px] text-ink">
                  <LinkedText segs={howLinks[i]} />
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-4 flex items-center gap-2 text-[15px] text-ink-soft">
            <MapPin size={16} className="shrink-0 text-encre" aria-hidden />
            {step.where.label}
          </p>
        </section>
        <section className="bg-white p-5 sm:p-7">
          <h3 className="text-sm font-bold text-ink-mute">{t("step.bring")}</h3>
          {step.bring.length ? (
            <ul className="mt-3 space-y-2">
              {step.bring.map((b) => (
                <li key={b.label} className="flex items-center gap-2.5 text-[16px] text-ink">
                  <span className="size-5 shrink-0 rounded border-2 border-rule" aria-hidden />
                  {b.label}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-ink-soft">—</p>
          )}
        </section>
      </div>

      {step.factsToShow.length > 0 && (
        <div className="border-t border-rule p-5 sm:p-7">
          <h3 className="mb-3 text-sm font-bold text-ink-mute">{t("step.sources")}</h3>
          <FactsBlock step={step} compact />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule bg-paper/60 p-4 sm:px-7">
        <p className="text-sm text-ink-mute">{t("step.closest")}</p>
        <PrimaryActions step={step} labels={{ open: t("step.open"), done: t("step.mark") }} />
      </div>
    </article>
  );
}

/* ---------------- A step in a list: a form row with a box to tick ---------------- */

export function StepRow({ step }: { step: PlanStep }) {
  const t = useT();
  const mode = useMode();
  const lang = useLang();
  const { done, toggle } = useStatus(step);
  const title = pickCopy(step.title, mode);
  return (
    <li className="flex items-center gap-2 border-b border-grid-line pl-2 pr-3 last:border-b-0 sm:pl-3">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={done}
        aria-label={`${done ? t("step.undo") : t("step.mark")}: ${title}`}
        className="grid size-11 shrink-0 place-items-center rounded-sm"
      >
        <span className={cn("grid size-6 place-items-center rounded-xs border-2", done ? "border-encre bg-encre text-white" : "border-field-line bg-sheet")}>
          {done && <Check size={16} strokeWidth={3} aria-hidden />}
        </span>
      </button>
      <Link href={`/app/step/${step.id}`} className="group flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3">
        <span className="min-w-0 flex-1">
          <span className={cn("block font-semibold text-ink group-hover:text-encre", done && "text-ink-mute line-through")}>{title}</span>
          <span className="block text-[15px] text-ink-mute">
            {done ? t("ui.done") : step.dueDate ? t("today.due", { date: formatLongDate(step.dueDate, lang) }) : t("today.nodate")}
          </span>
        </span>
        {!done && <DueChip dueDate={step.dueDate} urgency={step.urgency} className="hidden md:inline-flex" />}
        <ChevronRight size={20} aria-hidden className="shrink-0 text-ink-mute group-hover:text-encre" />
      </Link>
    </li>
  );
}
