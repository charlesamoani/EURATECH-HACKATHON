"use client";
import Link from "next/link";
import { ArrowRight, Flame, ScanSearch, Mail, BookOpenText, Star } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { pickCopy, useLang, useMode, usePlan, useT, useToday } from "@/store/hooks";
import { levelFor, streakFor, weekFor, xpFor, XP_PER_STEP } from "@/lib/game";
import { journeys } from "@/lib/content";
import { cn } from "@/lib/cn";
import { Pictogram } from "@/components/Pictogram";
import type { PlanStep } from "@/lib/contracts";

export function useGame() {
  const steps = usePlan();
  const reports = useAppStore((s) => s.reports);
  const visitDays = useAppStore((s) => s.visitDays);
  const today = useToday();
  const xp = xpFor(steps, reports);
  return { steps, xp, ...levelFor(xp), streak: streakFor(visitDays ?? [], today), week: weekFor(visitDays ?? [], today) };
}

export function LevelCard({ className }: { className?: string }) {
  const t = useT();
  const g = useGame();
  return (
    <section className={cn("relative overflow-hidden rounded-[var(--radius-card)] bg-nuit p-5 text-white", className)} aria-label={t("game.level", { n: g.level })}>
      <div className="guilloche absolute inset-0 opacity-70" aria-hidden />
      <div className="relative flex items-center gap-4">
        <div className="relative grid size-14 shrink-0 place-items-center rounded-full bg-or text-nuit shadow-[0_4px_0_var(--or-deep)]">
          <Star size={26} fill="currentColor" aria-hidden />
          <span className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full bg-rouge font-display text-xs font-extrabold text-white ring-2 ring-nuit">{g.level}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-extrabold leading-none text-white">{t("game.level", { n: g.level })}</p>
          <p className="mt-1 text-sm text-encre-clair">{t("game.xp", { xp: g.xp })}</p>
        </div>
      </div>
      <div className="relative mt-4 h-3 overflow-hidden rounded-full bg-white/12" role="progressbar" aria-valuemin={0} aria-valuemax={g.next} aria-valuenow={g.into}>
        <div className="shine h-full rounded-full bg-gradient-to-r from-encre-clair via-white to-rouge transition-[width] duration-700" style={{ width: `${Math.max(4, g.pct * 100)}%` }} />
      </div>
      <p className="relative mt-2 text-[13px] text-white/70">{t("game.toNext", { n: g.next - g.into, level: g.level + 1 })}</p>
    </section>
  );
}

export function StreakCard({ className }: { className?: string }) {
  const t = useT();
  const lang = useLang();
  const g = useGame();
  const fmt = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { weekday: "narrow", timeZone: "UTC" });
  return (
    <section className={cn("rounded-[var(--radius-card)] border border-brume bg-white p-5", className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-extrabold">{t("game.week")}</h2>
        <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold", g.streak > 0 ? "bg-rouge-bg text-rouge" : "bg-papier text-none")}>
          <Flame size={16} className={g.streak > 0 ? "anim-float" : ""} aria-hidden />
          {g.streak}
        </span>
      </div>
      <ol className="mt-4 grid grid-cols-7 gap-1.5">
        {g.week.map((d) => (
          <li key={d.day} className="flex flex-col items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase text-none">{fmt.format(new Date(d.day + "T00:00:00Z"))}</span>
            <span
              className={cn(
                "grid size-8 place-items-center rounded-full border-2 text-xs font-bold transition-transform",
                d.visited ? "border-rouge bg-rouge text-white" : "border-brume bg-papier text-none",
                d.isToday && "scale-110 ring-2 ring-rouge/30 ring-offset-2",
              )}
            >
              {d.visited ? <Flame size={14} aria-hidden /> : ""}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[13px] text-graphite">{t("game.streak", { n: g.streak })}</p>
    </section>
  );
}

function questsFrom(steps: PlanStep[]): PlanStep[] {
  return steps.filter((s) => s.status !== "done" && s.needsFirst.length === 0).slice(0, 3);
}

export function QuestCard({ className }: { className?: string }) {
  const t = useT();
  const mode = useMode();
  const { steps } = useGame();
  const quests = questsFrom(steps);
  return (
    <section className={cn("rounded-[var(--radius-card)] border border-brume bg-white p-5", className)}>
      <h2 className="font-display text-lg font-extrabold">{t("game.quests")}</h2>
      {quests.length === 0 ? (
        <p className="mt-2 text-[15px] text-graphite">{t("game.quests.empty")}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {quests.map((q) => (
            <li key={q.id}>
              <Link href={`/app/step/${q.id}`} className="group flex items-center gap-3 rounded-xl border-2 border-brume p-2.5 transition-colors hover:border-encre-clair hover:bg-papier">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-papier">
                  <Pictogram name={q.icon} size={24} />
                </span>
                <span className="line-clamp-2 min-w-0 flex-1 text-[14px] font-semibold leading-snug text-nuit">{pickCopy(q.title, mode)}</span>
                <span className="shrink-0 rounded-full bg-or/20 px-2 py-0.5 text-xs font-extrabold text-or-deep">{t("game.reward", { xp: XP_PER_STEP })}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Toolbox({ className }: { className?: string }) {
  const t = useT();
  const profile = useAppStore((s) => s.profile);
  const hasCheck = profile && journeys[profile.journey].depth !== "stub" && profile.journey !== "refugee-first-steps";
  const tools = [
    hasCheck && { href: "/app/check/student_permit_renewal_lille", title: t("game.tool.check"), desc: t("game.tool.check.d"), Icon: ScanSearch, tone: "bg-encre text-white press" },
    { href: "/app/letter", title: t("game.tool.letter"), desc: t("game.tool.letter.d"), Icon: Mail, tone: "bg-rouge text-white press press-rouge" },
    { href: "/app/words", title: t("game.tool.words"), desc: t("game.tool.words.d"), Icon: BookOpenText, tone: "bg-white text-encre border-2 border-brume press press-white" },
  ].filter(Boolean) as { href: string; title: string; desc: string; Icon: typeof Mail; tone: string }[];
  return (
    <section className={cn("rounded-[var(--radius-card)] border border-brume bg-white p-5", className)}>
      <h2 className="font-display text-lg font-extrabold">{t("game.toolbox")}</h2>
      <ul className="mt-3 space-y-2.5">
        {tools.map(({ href, title, desc, Icon, tone }) => (
          <li key={href}>
            <Link href={href} className="group flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-papier">
              <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", tone)}>
                <Icon size={20} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-nuit">{title}</span>
                <span className="block truncate text-[13px] text-graphite">{desc}</span>
              </span>
              <ArrowRight size={16} className="shrink-0 text-none transition-transform group-hover:translate-x-1 group-hover:text-encre" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

