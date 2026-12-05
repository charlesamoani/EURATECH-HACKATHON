"use client";
import Link from "next/link";
import { ArrowRight, ScanSearch, Mail, BookOpenText } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { pickCopy, useMode, usePlan, useT } from "@/store/hooks";
import { nextStep } from "@/lib/journey/plan";
import { journeys } from "@/lib/content";
import { cn } from "@/lib/cn";
import { Pictogram } from "@/components/Pictogram";

/** Plain progress: how many steps are done and which one comes next. No points. */
export function ProgressCard({ className }: { className?: string }) {
  const t = useT();
  const mode = useMode();
  const steps = usePlan();
  const done = steps.filter((s) => s.status === "done").length;
  const total = steps.length;
  const next = nextStep(steps);
  return (
    <section className={cn("rounded-[var(--radius-card)] border border-brume bg-white p-5", className)}>
      <h2 className="font-display text-lg font-extrabold">{t("progress.title")}</h2>
      <p className="mt-1 text-[15px] text-graphite">{t("path.progress", { done, total })}</p>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-brume" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label={t("path.progress", { done, total })}>
        <div className="h-full rounded-full bg-encre transition-[width] duration-500" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>
      {next ? (
        <Link href={`/app/step/${next.id}`} className="group mt-4 flex items-center gap-3 rounded-xl border-2 border-brume p-2.5 transition-colors hover:border-encre-clair hover:bg-papier">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-papier">
            <Pictogram name={next.icon} size={24} />
          </span>
          <span className="min-w-0 flex-1 text-[14px] leading-snug text-nuit">
            <span className="block text-[12px] font-bold uppercase tracking-wide text-graphite">{t("progress.next")}</span>
            <span className="line-clamp-2 font-semibold">{pickCopy(next.title, mode)}</span>
          </span>
          <ArrowRight size={16} className="shrink-0 text-none transition-transform group-hover:translate-x-1 group-hover:text-encre" aria-hidden />
        </Link>
      ) : (
        <p className="mt-3 text-[15px] text-graphite">{t("progress.alldone")}</p>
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

