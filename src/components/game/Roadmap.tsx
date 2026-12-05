"use client";
/**
 * The Path. Each phase is a section: a centred title between rules, a step
 * count and a fold button. Step nodes alternate left and right of the centre,
 * each a round illustration with a coloured ring and a status badge, with a
 * card on the outer side. Dashed curves link the nodes. On a phone, nodes keep
 * a gentle zigzag on the left and cards line up on the right.
 */
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronDown, Lock, Play, Route, Clock } from "lucide-react";
import type { Phase, PlanStep } from "@/lib/contracts";
import { pickCopy, useMode, useT } from "@/store/hooks";
import { nextStep, PHASES, phaseProgress } from "@/lib/journey/plan";
import { formatDate } from "@/lib/journey/dates";
import { cn } from "@/lib/cn";
import { XP_PER_STEP } from "@/lib/game";
import { Mascot } from "./Mascot";
import { StepArt } from "./StepArt";

type NodeState = "done" | "current" | "open" | "locked" | "detour" | "paused";

function stateOf(s: PlanStep, currentId?: string): NodeState {
  if (s.status === "done") return "done";
  if (s.id === currentId) return "current";
  if (s.pausedBy) return "paused";
  if (s.origin === "recovery") return s.needsFirst.length ? "locked" : "detour";
  if (s.needsFirst.length > 0) return "locked";
  return "open";
}

const RING: Record<NodeState, string> = {
  done: "ring-ok",
  current: "ring-encre",
  open: "ring-encre-clair",
  locked: "ring-brume",
  detour: "ring-or",
  paused: "ring-or",
};

const PHASE_ACCENT: Record<Phase, string> = {
  before_flight: "bg-encre",
  first_week: "bg-nuit",
  first_month: "bg-rouge",
  settling_in: "bg-or",
};

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function connector(a: { x: number; y: number }, b: { x: number; y: number }, ra: number, rb: number): string {
  const y1 = a.y + ra + 8;
  const y2 = b.y - rb - 8;
  const my = (y1 + y2) / 2;
  return `M ${a.x} ${y1} C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${y2}`;
}

function Badge({ state, index }: { state: NodeState; index: number }) {
  const base = "absolute -bottom-0.5 -right-0.5 z-10 grid size-7 place-items-center rounded-full text-white ring-[3px] ring-white";
  if (state === "done")
    return (
      <span className={cn(base, "bg-ok")}>
        <Check size={15} strokeWidth={3.2} aria-hidden />
      </span>
    );
  if (state === "locked")
    return (
      <span className={cn(base, "bg-none")}>
        <Lock size={13} strokeWidth={2.6} aria-hidden />
      </span>
    );
  if (state === "detour" || state === "paused")
    return (
      <span className={cn(base, "bg-or text-nuit")}>
        <Route size={14} strokeWidth={2.6} aria-hidden />
      </span>
    );
  if (state === "current")
    return (
      <span className={cn(base, "bg-rouge")}>
        <Play size={12} strokeWidth={3} fill="currentColor" aria-hidden />
      </span>
    );
  return <span className={cn(base, "bg-encre font-display text-[12px] font-extrabold")}>{index}</span>;
}

function StatusPill({ state, step, titleOf }: { state: NodeState; step: PlanStep; titleOf: (id: string) => string }) {
  const t = useT();
  const cls = "inline-block max-w-full truncate rounded-full px-2.5 py-0.5 text-[12px] font-bold";
  switch (state) {
    case "done":
      return <span className={cn(cls, "bg-ok-bg text-ok")}>{t("path.status.done")} · +{XP_PER_STEP} XP</span>;
    case "current":
      return <span className={cn(cls, "bg-encre text-white")}>{t("path.status.next")} · +{XP_PER_STEP} XP</span>;
    case "paused":
      return <span className={cn(cls, "border border-or bg-white text-nuit")}>{t("path.status.paused")}</span>;
    case "detour":
      return <span className={cn(cls, "bg-or text-nuit")}>{t("path.status.detour")}</span>;
    case "locked":
      return (
        <span className={cn(cls, "bg-brume text-graphite")}>
          {step.origin === "recovery" ? t("path.status.detour") : t("path.status.locked")} · {t("path.after", { step: titleOf(step.needsFirst[0]) })}
        </span>
      );
    default:
      return (
        <span className={cn(cls, step.status === "in_progress" ? "bg-encre/10 text-encre" : "bg-papier text-graphite")}>
          {step.status === "in_progress" ? t("path.status.progress") : t("path.status.todo")}
        </span>
      );
  }
}

type SectionProps = { phase: Phase; steps: PlanStep[]; index: number; currentId?: string; globalStart: number; titleOf: (id: string) => string };

function PhaseSection({ phase, steps, index, currentId, globalStart, titleOf }: SectionProps) {
  const t = useT();
  const mode = useMode();
  const [ref, w] = useWidth<HTMLDivElement>();
  const done = steps.filter((s) => s.status === "done").length;
  const complete = done === steps.length;
  const hasCurrent = steps.some((s) => s.id === currentId);
  const [open, setOpen] = useState(!complete || hasCurrent);
  const currentRef = useRef<HTMLAnchorElement>(null);

  // Bring the current node into view once the layout is known.
  const measured = w > 0;
  useEffect(() => {
    const el = currentRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top > window.innerHeight * 0.85) el.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [measured]);

  const wide = w >= 620;
  const R = wide ? 46 : 38;
  const ROW = wide ? 168 : 152;
  const TOP = R + 22;
  const SWING = wide ? 74 : 0;
  const pts = steps.map((_, i) => {
    const y = TOP + i * ROW;
    if (wide) return { x: w / 2 + (i % 2 === 0 ? -SWING : SWING), y };
    return { x: i % 2 === 0 ? R + 6 : R + 34, y };
  });
  const STAMP = 26;
  const end = { x: wide ? w / 2 : R + 20, y: TOP + steps.length * ROW - ROW / 3 };
  const height = end.y + STAMP + 28;
  const cardW = wide ? Math.min(300, w / 2 - SWING - R - 26) : Math.max(150, w - (R * 2 + 34) - 20);

  return (
    <section aria-labelledby={`ph-${phase}`} className="anim-rise" style={{ animationDelay: `${index * 80}ms` }}>
      <header className="px-2 text-center">
        <div className="flex items-center gap-3 sm:gap-4">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-nuit/20" aria-hidden />
          <span className={cn("size-2.5 shrink-0 rotate-45 rounded-[3px]", PHASE_ACCENT[phase])} aria-hidden />
          <h2 id={`ph-${phase}`} className="font-display text-xl font-extrabold tracking-tight text-nuit sm:text-2xl">
            {t(`phase.${phase}`)}
          </h2>
          <span className={cn("size-2.5 shrink-0 rotate-45 rounded-[3px]", PHASE_ACCENT[phase])} aria-hidden />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-nuit/20" aria-hidden />
        </div>
        <p className="mt-1 text-[13px] font-semibold text-graphite">
          {t("game.section", { n: index + 1 })} · {t("path.steps", { done, total: steps.length })}
        </p>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={`ph-body-${phase}`}
          aria-label={open ? t("path.collapse") : t("path.expand")}
          className="mx-auto mt-2 grid size-9 place-items-center rounded-full border border-brume bg-white text-graphite transition-colors hover:border-encre hover:text-encre"
        >
          <ChevronDown size={18} className={cn("transition-transform duration-300", open && "rotate-180")} aria-hidden />
        </button>
      </header>

      <div
        id={`ph-body-${phase}`}
        ref={ref}
        className={cn("path-field relative mt-3 overflow-hidden transition-[height,opacity] duration-500 ease-out", open ? "opacity-100" : "opacity-0")}
        style={{ height: open ? (measured ? height : 240) : 0 }}
        inert={!open}
      >
        {measured && (
          <>
            {/* Faint concentric rings and the dashed trail */}
            <svg className="pointer-events-none absolute inset-0" width={w} height={height} aria-hidden>
              {[150, 270, 390].map((rad) => (
                <circle key={rad} cx={wide ? w / 2 : R + 20} cy={height / 2} r={rad} fill="none" stroke="var(--nuit)" strokeOpacity="0.055" strokeWidth="1.5" />
              ))}
              {pts.map((p, i) => {
                const last = i === pts.length - 1;
                const b = last ? end : pts[i + 1];
                const s = steps[i];
                const nx = steps[i + 1];
                const lit = s.status === "done" && (last || nx.status === "done" || nx.id === currentId);
                const gold = s.origin === "recovery" || nx?.origin === "recovery" || !!nx?.pausedBy;
                return (
                  <path
                    key={s.id}
                    d={connector(p, b, R, last ? STAMP : R)}
                    fill="none"
                    stroke={gold ? "var(--or)" : lit ? "var(--encre)" : "var(--nuit)"}
                    strokeOpacity={gold || lit ? 0.85 : 0.28}
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeDasharray="7 9"
                  />
                );
              })}
            </svg>

            {steps.map((s, i) => {
              const st = stateOf(s, currentId);
              const p = pts[i];
              const leftSide = wide && i % 2 === 0;
              const n = globalStart + i + 1;
              const top = p.y - 40;
              const cardStyle = wide
                ? leftSide
                  ? { top, left: p.x - R - 22 - cardW, width: cardW }
                  : { top, left: p.x + R + 22, width: cardW }
                : { top, left: R * 2 + 46, width: cardW };
              const delay = index * 80 + i * 55;
              return (
                <div key={s.id}>
                  <Link
                    ref={st === "current" ? currentRef : undefined}
                    href={`/app/step/${s.id}`}
                    aria-label={`${n}. ${pickCopy(s.title, mode)}`}
                    className="anim-pop-in-b group absolute z-[5] rounded-full outline-offset-4"
                    style={{ left: p.x - R, top: p.y - R, width: R * 2, height: R * 2, animationDelay: `${delay}ms` }}
                  >
                    {st === "current" && <span className="anim-pulse-ring absolute inset-0 rounded-full border-4 border-encre" aria-hidden />}
                    <span
                      className={cn(
                        "absolute inset-0 grid place-items-center rounded-full bg-white ring-[5px] transition-transform duration-200 group-hover:scale-[1.06] group-active:scale-95",
                        RING[st],
                        st === "current" && "shadow-[0_12px_28px_-8px_rgba(34,54,209,.6)]",
                      )}
                    >
                      <StepArt icon={s.icon} size={R * 2 - 8} detour={s.origin === "recovery"} muted={st === "locked" || st === "paused"} />
                    </span>
                    <Badge state={st} index={n} />
                    {s.urgency === "overdue" && st !== "done" && (
                      <span className="absolute -left-1 -top-1 z-10 grid size-6 place-items-center rounded-full bg-rouge text-[12px] font-extrabold text-white ring-[3px] ring-white" title={t("game.overdue")}>
                        !
                      </span>
                    )}
                  </Link>

                  <Link
                    href={`/app/step/${s.id}`}
                    tabIndex={-1}
                    className={cn(
                      "absolute z-[4] rounded-2xl border-2 bg-white px-3.5 py-3 shadow-[0_12px_30px_-20px_rgba(11,16,69,.55)] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-20px_rgba(11,16,69,.6)]",
                      leftSide ? "anim-slide-left text-right" : "anim-slide-right",
                      st === "current" ? "border-encre" : st === "detour" || st === "paused" ? "border-or" : "border-brume hover:border-encre-clair",
                    )}
                    style={{ ...cardStyle, animationDelay: `${delay + 80}ms` }}
                  >
                    <StatusPill state={st} step={s} titleOf={titleOf} />
                    <p className={cn("mt-1.5 line-clamp-2 font-display text-[15px] font-extrabold leading-snug", st === "locked" ? "text-graphite" : "text-nuit")}>
                      {pickCopy(s.title, mode)}
                    </p>
                    {(s.dueDate || s.minutes) && (
                      <p className={cn("mt-1 flex items-center gap-1 text-[12px] font-semibold text-graphite", leftSide && "justify-end")}>
                        <Clock size={12} aria-hidden />
                        {s.dueDate ? formatDate(s.dueDate) : t("step.minutes", { n: s.minutes ?? 0 })}
                      </p>
                    )}
                  </Link>

                  {st === "current" && wide && (
                    <span className="pointer-events-none absolute z-[3]" style={{ left: (leftSide ? p.x + 2 * SWING : p.x - 2 * SWING) - 30, top: p.y - 30 }} aria-hidden>
                      <span className="absolute -top-9 left-1/2 -translate-x-1/2">
                        <span className="anim-float block whitespace-nowrap rounded-xl border-2 border-brume bg-white px-2.5 py-1 font-display text-[12px] font-extrabold uppercase tracking-wider text-encre shadow-[0_3px_0_var(--brume)]">
                          {t("game.here")}
                        </span>
                      </span>
                      <Mascot size={60} className="anim-float" />
                    </span>
                  )}
                </div>
              );
            })}

            <div className="absolute z-[5]" style={{ left: end.x - STAMP, top: end.y - STAMP }}>
              <span
                className={cn(
                  "grid place-items-center rounded-full border-[3px] font-display text-[11px] font-extrabold leading-none",
                  complete ? "anim-earned -rotate-6 border-or bg-or text-nuit shadow-[0_5px_0_var(--or-deep)]" : "border-dashed border-nuit/25 bg-white text-graphite",
                )}
                style={{ width: STAMP * 2, height: STAMP * 2 }}
                title={complete ? t("game.stamp.done") : t("game.stamp.left", { n: steps.length - done })}
              >
                {complete ? <Check size={22} strokeWidth={3} aria-hidden /> : `${done}/${steps.length}`}
              </span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export function Roadmap({ steps }: { steps: PlanStep[] }) {
  const mode = useMode();
  const current = nextStep(steps);
  const progress = phaseProgress(steps);
  const titleOf = (id: string) => {
    const s = steps.find((x) => x.id === id);
    return s ? pickCopy(s.title, mode) : id;
  };
  const phases = PHASES.filter((p) => (progress.find((x) => x.phase === p)?.total ?? 0) > 0);
  const phaseStart = phases.reduce<number[]>((acc, _p, i) => {
    acc.push(i === 0 ? 0 : acc[i - 1] + steps.filter((s) => s.phase === phases[i - 1]).length);
    return acc;
  }, []);

  return (
    <div className="space-y-12">
      {phases.map((phase, i) => (
        <PhaseSection
          key={phase}
          phase={phase}
          index={i}
          steps={steps.filter((s) => s.phase === phase)}
          currentId={current?.id}
          globalStart={phaseStart[i]}
          titleOf={titleOf}
        />
      ))}
    </div>
  );
}
