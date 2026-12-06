"use client";
/**
 * One content set, three presenters. Components choose copy by uiMode with the
 * fallback chain expert -> standard -> guided. Never fork pages per mode.
 */
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, ChevronDown, Clock, ExternalLink, MapPin, RotateCcw, ScanSearch, Undo2, Info, Lock } from "lucide-react";
import type { PlanStep, StepStatus } from "@/lib/contracts";
import { useAppStore } from "@/store/useAppStore";
import { pickCopy, pickList, usePlan, useT } from "@/store/hooks";
import { DetourNote } from "./DetourNote";
import { WhyForYou } from "./WhyForYou";
import { Pictogram } from "./Pictogram";
import { DueChip, SourceChip, StampChip } from "./Chips";
import { WordChip } from "./Words";
import { ReadAloudButton } from "./ReadAloudButton";
import { buttonVariants } from "./ui/button";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/journey/dates";
import { glossary } from "@/lib/content";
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
          {!compact && <p className="text-[15px] text-graphite">{f.statement}</p>}
          {f.showFigure || f.confidence !== "toVerify" ? (
            <SourceChip fact={f} compact={compact} />
          ) : (
            <a
              href={f.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-dashed border-brume bg-white px-2.5 py-1.5 text-[13px] font-semibold text-encre hover:border-encre-clair"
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
      <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-bg px-2.5 py-1 text-[13px] font-bold text-ok">
        <ScanSearch size={13} strokeWidth={3} aria-hidden /> {t("verdict.GREEN")}
      </span>
    );
  if (step.status === "in_progress")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-brume px-2.5 py-1 text-[13px] font-bold text-encre">
        <RotateCcw size={13} strokeWidth={3} aria-hidden /> {t("task.status.in_progress")}
      </span>
    );
  if (step.status === "blocked")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-bad-bg px-2.5 py-1 text-[13px] font-bold text-bad">
        <Lock size={13} strokeWidth={3} aria-hidden /> {t("task.status.blocked")}
      </span>
    );
  if (step.status === "needs_review")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-warn-bg px-2.5 py-1 text-[13px] font-bold text-warn">
        <Info size={13} strokeWidth={3} aria-hidden /> {t("task.status.needs_review")}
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
        className={cn(buttonVariants({ variant: done ? "secondary" : "primary" }), justDone && "anim-pop")}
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
      <div className="flex items-center justify-between text-sm font-semibold text-graphite">
        <Link href="/app/path" className="inline-flex min-h-11 items-center gap-1 text-encre hover:underline">
          ← {t("nav.path")}
        </Link>
        <span>{t("step.of", { n: index + 1, total })}</span>
      </div>

      <div className="mt-4 overflow-hidden rounded-[var(--radius-card)] border border-brume bg-white">
        <div className="paper-grid relative grid place-items-center bg-papier py-8">
          <div className={cn("rounded-3xl bg-white p-3 shadow-[0_12px_40px_-20px_rgba(14,16,51,.4)]", done && "anim-earned")}>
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
          <p className="mt-3 text-xl leading-relaxed text-graphite">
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
            <p className="mt-4 flex items-center gap-2 rounded-lg bg-papier px-3 py-2 text-[15px] text-graphite">
              <Lock size={16} className="text-encre" aria-hidden /> {t("path.needs")} {needs}
            </p>
          )}

          <ol className="mt-6 space-y-3">
            {how.map((h, i) => (
              <li key={i} className="flex items-center gap-4 rounded-[var(--radius-card)] bg-papier p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-encre font-display text-lg font-extrabold text-white">{i + 1}</span>
                <span className="text-lg font-semibold text-nuit">
                  <LinkedText segs={howLinks[i]} />
                </span>
              </li>
            ))}
          </ol>

          {showHow && (
            <div className="anim-rise mt-5 space-y-3 rounded-[var(--radius-card)] border border-brume p-4">
              <p className="flex items-center gap-2 font-semibold text-nuit">
                <MapPin size={18} className="text-encre" aria-hidden /> {step.where.label}
              </p>
              {step.bring.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {step.bring.map((b) => (
                    <li key={b.label} className="rounded-full bg-papier px-3 py-1 text-[15px] text-nuit">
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
              className={cn(buttonVariants({ variant: done ? "secondary" : "primary", size: "lg" }), "sm:col-span-2", justDone && "anim-pop")}
            >
              {done ? <Undo2 size={18} aria-hidden /> : <Check size={20} strokeWidth={3} aria-hidden />}
              {done ? t("step.undo") : t("step.done")}
            </button>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-sm text-none">{t("step.closest")}</p>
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
    <article className="overflow-hidden rounded-[var(--radius-card)] border border-brume bg-white">
      <div className="flex items-start gap-4 p-5 sm:p-7">
        <div className="hidden shrink-0 rounded-2xl bg-papier p-2.5 sm:block">
          <Pictogram name={step.icon} size={56} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <DueChip dueDate={step.dueDate} urgency={step.urgency} />
            <StatusLine step={step} />
            {step.minutes && (
              <span className="inline-flex items-center gap-1 rounded-full bg-papier px-2.5 py-1 text-[13px] font-semibold text-graphite">
                <Clock size={13} aria-hidden /> {t("step.minutes", { n: step.minutes })}
              </span>
            )}
            {step.infoOnly && <span className="rounded-full bg-papier px-2.5 py-1 text-[13px] font-semibold text-graphite">{t("step.infoonly")}</span>}
          </div>
          <H className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-3xl">{pickCopy(step.title, mode)}</H>
          <p className="mt-2 text-[17px] leading-relaxed text-graphite">
            <LinkedText segs={whyLinks} />
          </p>
          <DetourNote step={step} />
          <WhyForYou step={step} className="mt-4" />
          {step.dueDate && step.windowEnd && (
            <p className="mt-2 text-[15px] font-semibold text-nuit">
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

      <div className="grid gap-px border-t border-brume bg-brume sm:grid-cols-2">
        <section className="bg-white p-5 sm:p-7">
          <h3 className="text-sm font-bold uppercase tracking-wide text-none">{t("step.how")}</h3>
          <ol className="mt-3 space-y-2.5">
            {how.map((h, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-brume text-[13px] font-bold text-encre">{i + 1}</span>
                <span className="text-[16px] text-nuit">
                  <LinkedText segs={howLinks[i]} />
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-4 flex items-center gap-2 text-[15px] text-graphite">
            <MapPin size={16} className="shrink-0 text-encre" aria-hidden />
            {step.where.label}
          </p>
        </section>
        <section className="bg-white p-5 sm:p-7">
          <h3 className="text-sm font-bold uppercase tracking-wide text-none">{t("step.bring")}</h3>
          {step.bring.length ? (
            <ul className="mt-3 space-y-2">
              {step.bring.map((b) => (
                <li key={b.label} className="flex items-center gap-2.5 text-[16px] text-nuit">
                  <span className="size-5 shrink-0 rounded border-2 border-brume" aria-hidden />
                  {b.label}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-graphite">—</p>
          )}
        </section>
      </div>

      {step.factsToShow.length > 0 && (
        <div className="border-t border-brume p-5 sm:p-7">
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-none">{t("step.sources")}</h3>
          <FactsBlock step={step} compact />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brume bg-papier/60 p-4 sm:px-7">
        {step.origin === "user" ? <span /> : <p className="text-sm text-none">{t("step.closest")}</p>}
        <PrimaryActions step={step} labels={{ open: t("step.open"), done: t("step.mark") }} />
      </div>
    </article>
  );
}

/* ---------------- Expert: one dense row ---------------- */

export function StepRow({ step, defaultOpen = false }: { step: PlanStep; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const { done, toggle } = useStatus(step);
  const mode = "expert";
  const src = step.factsToShow[0];
  const termsFirst = step.words
    .map((w) => glossary.find((g) => g.id === w))
    .filter(Boolean)
    .map((g) => g!.fr);
  const rowHow = pickList(step.how, mode);
  const [whyLinks, ...howLinks] = linkAll([pickCopy(step.why, mode), ...rowHow]);
  return (
    <li className="border-b border-brume last:border-b-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 font-mono text-[13px] sm:flex-nowrap">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-9 min-w-0 flex-1 items-center gap-3 text-left">
          <ChevronDown size={16} className={cn("shrink-0 text-none transition-transform", open && "rotate-180")} aria-hidden />
          <span className="w-14 shrink-0 text-none">{step.id.split("-")[0]}</span>
          <span className={cn("truncate font-sans text-[15px] font-bold text-nuit", done && "text-none line-through")}>{pickCopy(step.title, mode)}</span>
        </button>
        <span className="w-24 shrink-0 text-graphite">{step.dueDate ?? "—"}</span>
        <span className="shrink-0">
          {step.dueDate ? <DueChip dueDate={step.dueDate} urgency={step.urgency} className="font-sans text-xs" /> : <span className="text-none">—</span>}
        </span>
        <span className="hidden w-40 shrink-0 truncate text-graphite md:block">{src ? `${src.sourceLabel ?? ""}` : "—"}</span>
        <span className="flex shrink-0 gap-1 font-sans">
          {step.where.url && (
            <a href={step.where.url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "secondary", size: "sm" })}>
              Open
            </a>
          )}
          <button type="button" onClick={toggle} aria-pressed={done} className={buttonVariants({ variant: done ? "secondary" : "primary", size: "sm" })}>
            {done ? "Undo" : "Done"}
          </button>
        </span>
      </div>
      {open && (
        <div className="anim-rise space-y-3 bg-papier/70 px-4 pb-4 pl-12 pt-1 text-[14px]">
          {termsFirst.length > 0 && (
            <p className="flex flex-wrap gap-1">
              {termsFirst.map((x) => (
                <StampChip key={x}>{x}</StampChip>
              ))}
            </p>
          )}
          <p className="text-graphite">
            <LinkedText segs={whyLinks} />
          </p>
          <WhyForYou step={step} />
          <ul className="list-inside list-disc text-nuit">
            {rowHow.map((h, i) => (
              <li key={h}>
                <LinkedText segs={howLinks[i]} />
              </li>
            ))}
          </ul>
          {step.bring.length > 0 && <p className="text-graphite">Bring: {step.bring.map((b) => b.label).join(" · ")}</p>}
          <FactsBlock step={step} compact />
          <Link href={`/app/step/${step.id}`} className="inline-flex items-center gap-1 font-semibold text-encre hover:underline">
            Details <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
      )}
    </li>
  );
}
