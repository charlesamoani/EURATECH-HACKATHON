"use client";
/**
 * Duolingo-style roadmap: each phase is a section with a winding trail of
 * step nodes and a stamp at the end. Tap a node for a card with the step,
 * its date and its reward. Done, current, open and locked states.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, Lock, ArrowRight, X } from "lucide-react";
import type { Phase, PlanStep } from "@/lib/contracts";
import { pickCopy, useMode, useT } from "@/store/hooks";
import { nextStep, PHASES, phaseProgress } from "@/lib/journey/plan";
import { Pictogram } from "@/components/Pictogram";
import { DueChip } from "@/components/Chips";
import { cn } from "@/lib/cn";
import { XP_PER_STEP } from "@/lib/game";
import { Mascot } from "./Mascot";

const W = 340; // trail width in px
const ROW = 124; // vertical distance between nodes
const AMP = 82; // horizontal swing
const TOP = 96; // room above the first node for the "you are here" bubble
const WAVE = [0, 0.75, 1, 0.75, 0, -0.75, -1, -0.75];

const PHASE_STYLE: Record<Phase, { band: string; text: string; sub: string; bar: string }> = {
  before_flight: { band: "bg-encre", text: "text-white", sub: "text-white/75", bar: "bg-white" },
  first_week: { band: "bg-nuit", text: "text-white", sub: "text-encre-clair", bar: "bg-encre-clair" },
  first_month: { band: "bg-rouge", text: "text-white", sub: "text-white/80", bar: "bg-white" },
  settling_in: { band: "bg-or", text: "text-nuit", sub: "text-nuit/70", bar: "bg-nuit" },
};

type NodeState = "done" | "current" | "open" | "locked";

function stateOf(s: PlanStep, currentId?: string): NodeState {
  if (s.status === "done") return "done";
  if (s.id === currentId) return "current";
  if (s.needsFirst.length > 0) return "locked";
  return "open";
}

function trailPath(points: { x: number; y: number }[]): string {
  if (!points.length) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const my = (a.y + b.y) / 2;
    d += ` C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}`;
  }
  return d;
}

export function Roadmap({ steps }: { steps: PlanStep[] }) {
  const t = useT();
  const mode = useMode();
  const current = nextStep(steps);
  const progress = phaseProgress(steps);
  const [open, setOpen] = useState<string | null>(null);
  const currentRef = useRef<HTMLButtonElement>(null);
  const titleOf = (id: string) => {
    const s = steps.find((x) => x.id === id);
    return s ? pickCopy(s.title, mode) : id;
  };

  // Bring the current node into view once, like opening a lesson map.
  useEffect(() => {
    const el = currentRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top > window.innerHeight * 0.8) el.scrollIntoView({ block: "center", behavior: "smooth" });
  }, []);

  // Close the card on outside press or Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-node-card]") && !target.closest("[data-node]")) setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  // Running index of the first step in each phase, so the trail keeps winding across sections.
  const phaseStart = PHASES.reduce<Record<string, number>>((acc, ph, i) => {
    const prev = i === 0 ? 0 : acc[PHASES[i - 1]] + steps.filter((s) => s.phase === PHASES[i - 1]).length;
    acc[ph] = prev;
    return acc;
  }, {});

  return (
    <div className="space-y-10">
      {PHASES.map((phase, pi) => {
        const inPhase = steps.filter((s) => s.phase === phase);
        if (!inPhase.length) return null;
        const p = progress.find((x) => x.phase === phase)!;
        const style = PHASE_STYLE[phase];
        const points = inPhase.map((_, i) => {
          const wave = WAVE[(phaseStart[phase] + i) % WAVE.length];
          return { x: W / 2 + wave * AMP, y: TOP + i * ROW };
        });
        const stampY = TOP + inPhase.length * ROW + 10;
        const allPoints = [...points, { x: W / 2, y: stampY }];
        const height = stampY + 90;
        const doneUpTo = inPhase.findIndex((s) => s.status !== "done");
        const solidCount = doneUpTo === -1 ? allPoints.length : doneUpTo + 1;
        const startIndex = phaseStart[phase];

        return (
          <section key={phase} aria-labelledby={`ph-${phase}`} className="anim-rise" style={{ animationDelay: `${pi * 80}ms` }}>
            {/* Section banner */}
            <div className={cn("relative overflow-hidden rounded-[var(--radius-card)] p-5 shadow-[0_5px_0_rgba(11,16,69,.18)] sm:p-6", style.band)}>
              <div className="guilloche absolute inset-0 opacity-60" aria-hidden />
              <div className="relative flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className={cn("font-display text-xs font-extrabold uppercase tracking-[0.22em]", style.sub)}>{t("game.section", { n: pi + 1 })}</p>
                  <h2 id={`ph-${phase}`} className={cn("mt-1 font-display text-2xl font-extrabold", style.text)}>
                    {t(`phase.${phase}`)}
                  </h2>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-2.5 w-40 overflow-hidden rounded-full bg-black/15 sm:w-56">
                      <div className={cn("h-full rounded-full transition-[width] duration-700", style.bar)} style={{ width: `${p.total ? (p.done / p.total) * 100 : 0}%` }} />
                    </div>
                    <span className={cn("text-sm font-bold", style.text)}>
                      {p.done}/{p.total}
                    </span>
                  </div>
                </div>
                <div className={cn("hidden shrink-0 rotate-6 rounded-xl border-[3px] border-current px-3 py-1.5 font-display text-sm font-extrabold uppercase tracking-wider opacity-90 sm:block", style.text)}>
                  {p.complete ? t("game.stamp.done") : t("game.stamp.left", { n: p.total - p.done })}
                </div>
              </div>
            </div>

            {/* Trail */}
            <div className="relative mx-auto mt-2 max-w-full" style={{ width: W, height }}>
              <svg width={W} height={height} className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 overflow-visible" aria-hidden>
                <path d={trailPath(allPoints)} fill="none" stroke="#cfd4e6" strokeWidth="9" strokeLinecap="round" strokeDasharray="0.5 19" />
                {solidCount > 1 && (
                  <path
                    d={trailPath(allPoints.slice(0, solidCount))}
                    fill="none"
                    stroke="var(--encre)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    pathLength={1}
                    className="path-draw"
                  />
                )}
              </svg>

              <ol className="absolute left-1/2 top-0 -translate-x-1/2" style={{ width: W, height }}>
                {inPhase.map((s, i) => {
                  const st = stateOf(s, current?.id);
                  const pt = points[i];
                  const size = st === "current" ? 92 : 76;
                  const isOpen = open === s.id;
                  const cardLeft = Math.min(Math.max(pt.x - 150, -6), W - 294);
                  const mascotLeft = pt.x > W / 2 ? pt.x - size / 2 - 78 : pt.x + size / 2 + 18;
                  return (
                    <li key={s.id} className="absolute" style={{ left: 0, top: 0 }}>
                      {st === "current" && (
                        <>
                          <span className="absolute z-10 -translate-x-1/2" style={{ left: pt.x, top: pt.y - size / 2 - 52 }}>
                            <span className="anim-float relative block whitespace-nowrap rounded-xl border-2 border-brume bg-white px-3 py-1.5 font-display text-sm font-extrabold uppercase tracking-wider text-encre shadow-[0_3px_0_var(--brume)]">
                              {t("game.here")}
                              <span className="absolute left-1/2 top-full size-3 -translate-x-1/2 -translate-y-1.5 rotate-45 border-b-2 border-r-2 border-brume bg-white" />
                            </span>
                          </span>
                          <span className="absolute" style={{ left: mascotLeft, top: pt.y - 34 }}>
                            <Mascot size={60} className="anim-float" />
                          </span>
                        </>
                      )}

                      <button
                        ref={st === "current" ? currentRef : undefined}
                        type="button"
                        data-node
                        aria-expanded={isOpen}
                        aria-label={`${startIndex + i + 1}. ${pickCopy(s.title, mode)}`}
                        onClick={() => setOpen(isOpen ? null : s.id)}
                        className={cn(
                          "press anim-pop-in-b absolute z-[5] grid place-items-center rounded-full outline-offset-4",
                          st === "done" && "bg-encre text-white",
                          st === "current" && "bg-rouge text-white press-rouge",
                          st === "open" && "border-[3px] border-encre bg-white press-white",
                          st === "locked" && "bg-brume text-none [--lip:#c9cddb]",
                        )}
                        style={{ left: pt.x - size / 2, top: pt.y - size / 2, width: size, height: size, animationDelay: `${120 + i * 60}ms` }}
                      >
                        {st === "current" && <span className="anim-pulse-ring absolute inset-0 rounded-full border-4 border-rouge" aria-hidden />}
                        {st === "done" ? (
                          <Check size={34} strokeWidth={3.5} aria-hidden />
                        ) : st === "locked" ? (
                          <Lock size={26} aria-hidden />
                        ) : st === "current" ? (
                          <span className="grid size-[66px] place-items-center rounded-full bg-white">
                            <Pictogram name={s.icon} size={44} />
                          </span>
                        ) : (
                          <Pictogram name={s.icon} size={42} />
                        )}
                        {st !== "done" && s.urgency === "overdue" && (
                          <span className="absolute -right-1 -top-1 grid size-6 place-items-center rounded-full bg-rouge text-[11px] font-extrabold text-white ring-[3px] ring-papier" title={t("game.overdue")}>
                            !
                          </span>
                        )}
                      </button>

                      {/* Label under the node */}
                      <span
                        className={cn("absolute z-[4] w-36 -translate-x-1/2 text-center text-[13px] font-semibold leading-tight", st === "locked" ? "text-none" : "text-nuit")}
                        style={{ left: pt.x, top: pt.y + size / 2 + 8 }}
                      >
                        <span className="line-clamp-2 rounded-lg bg-papier/95 px-1.5 py-0.5 box-decoration-clone">{pickCopy(s.title, mode)}</span>
                      </span>

                      {isOpen && (
                        <div
                          data-node-card
                          role="group"
                          aria-label={pickCopy(s.title, mode)}
                          className="anim-pop-in absolute z-30 w-[300px] max-w-[calc(100vw-2rem)] rounded-[var(--radius-card)] border-2 border-brume bg-white p-4 shadow-[0_18px_40px_-18px_rgba(11,16,69,.45)]"
                          style={{ left: cardLeft, top: pt.y + size / 2 + 14 }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-lg font-extrabold leading-snug">{pickCopy(s.title, mode)}</h3>
                            <button type="button" onClick={() => setOpen(null)} className="-mr-1 -mt-1 grid size-8 shrink-0 place-items-center rounded-full text-none hover:bg-papier" aria-label="Close">
                              <X size={16} aria-hidden />
                            </button>
                          </div>
                          <p className="mt-1 line-clamp-3 text-[15px] text-graphite">{pickCopy(s.why, mode)}</p>
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {st !== "done" && s.dueDate && <DueChip dueDate={s.dueDate} urgency={s.urgency} />}
                            <span className="rounded-full bg-or/20 px-2.5 py-1 text-xs font-extrabold text-or-deep">{t("game.reward", { xp: XP_PER_STEP })}</span>
                          </div>
                          {st === "locked" && (
                            <p className="mt-3 flex items-start gap-2 rounded-lg bg-papier px-3 py-2 text-sm text-graphite">
                              <Lock size={14} className="mt-0.5 shrink-0 text-encre" aria-hidden />
                              {t("game.locked", { steps: s.needsFirst.map(titleOf).join(", ") })}
                            </p>
                          )}
                          <Link
                            href={`/app/step/${s.id}`}
                            className={cn(
                              "press mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-btn)] font-display text-base font-extrabold uppercase tracking-wide",
                              st === "locked" ? "border-2 border-brume bg-white text-nuit press-white" : st === "done" ? "border-2 border-brume bg-white text-encre press-white" : "bg-encre text-white",
                            )}
                          >
                            {st === "done" ? t("game.review") : st === "locked" ? t("game.anyway") : `${t("game.start")} · ${t("game.reward", { xp: XP_PER_STEP })}`}
                            <ArrowRight size={18} aria-hidden />
                          </Link>
                        </div>
                      )}
                    </li>
                  );
                })}

                {/* End-of-section stamp */}
                <li className="absolute" style={{ left: W / 2 - 44, top: stampY - 44 }}>
                  <div
                    className={cn(
                      "grid size-[88px] place-items-center rounded-full border-[3px] border-dashed",
                      p.complete ? "anim-earned -rotate-6 border-solid border-or bg-or text-nuit shadow-[0_5px_0_var(--or-deep)]" : "border-brume bg-white text-none",
                    )}
                    role="img"
                    aria-label={`${t(`phase.${phase}`)}: ${p.done}/${p.total}`}
                  >
                    <div className="flex flex-col items-center leading-none">
                      {p.complete ? <Check size={30} strokeWidth={3.5} aria-hidden /> : <Lock size={22} aria-hidden />}
                      <span className="mt-1 font-display text-[11px] font-extrabold uppercase tracking-widest">{["I", "II", "III", "IV"][pi]}</span>
                    </div>
                  </div>
                </li>
              </ol>
            </div>
          </section>
        );
      })}
    </div>
  );
}
