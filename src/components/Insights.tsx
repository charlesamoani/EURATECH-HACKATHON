"use client";
import Link from "next/link";
import { ArrowRight, Lightbulb } from "lucide-react";
import { insights, type Insight } from "@/lib/insights";
import { countryPacks } from "@/lib/content";
import { countryName } from "@/lib/countries";
import { pickCopy, useMode, usePlan, useT } from "@/store/hooks";
import { useAppStore } from "@/store/useAppStore";
import { Pictogram } from "./Pictogram";
import { ReportProblemCard } from "./ReportProblem";
import { cn } from "@/lib/cn";

const TONE: Record<Insight["tone"], string> = {
  detour: "border-or bg-or/10",
  warn: "border-rouge/30 bg-rouge/5",
  good: "border-ok/30 bg-ok/5",
  info: "border-encre-clair/40 bg-encre/5",
};
const DOT: Record<Insight["tone"], string> = { detour: "bg-or", warn: "bg-rouge", good: "bg-ok", info: "bg-encre" };

export function InsightsPanel({ className }: { className?: string }) {
  const t = useT();
  const mode = useMode();
  const steps = usePlan();
  const profile = useAppStore((s) => s.profile);
  if (!profile) return null;
  const list = insights(steps, profile, { hasWordsPack: !!countryPacks[profile.nationality?.toUpperCase()] });
  const country = countryName(profile.nationality, profile.language);
  const fill = (v: Insight["vars"]) =>
    Object.fromEntries(
      Object.entries(v).map(([k, x]) => {
        if (typeof x === "object") {
          const s = steps.find((st) => st.id === x.stepId);
          return [k, s ? pickCopy(s.title, mode) : ""];
        }
        return [k, k === "country" ? country : x];
      }),
    );
  return (
    <section aria-labelledby="insights" className={cn("rounded-[var(--radius-card)] border border-brume bg-white p-5", className)}>
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-2xl bg-nuit text-or">
          <Lightbulb size={20} aria-hidden />
        </span>
        <div>
          <h2 id="insights" className="font-display text-xl font-bold">
            {t("insights.title")}
          </h2>
          <p className="text-[13px] text-graphite">{t("insights.lead")}</p>
        </div>
      </div>
      <ul className="mt-4 grid gap-3">
        {list.map((i, n) => {
          const vars = fill(i.vars);
          const body = (
            <>
              <span className="relative shrink-0">
                <Pictogram name={i.icon} size={36} />
                <span className={cn("absolute -right-1 -top-1 size-3 rounded-full ring-2 ring-white", DOT[i.tone])} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-nuit">{t(i.title, vars)}</span>
                <span className="mt-0.5 block text-[14px] text-graphite">
                  <span className="font-semibold text-nuit/70">{t("insights.why")}: </span>
                  {t(i.body, vars)}
                </span>
              </span>
              {i.href && <ArrowRight size={16} className="mt-1 shrink-0 text-encre transition-transform group-hover:translate-x-1" aria-hidden />}
            </>
          );
          return (
            <li key={i.id} className="anim-pop-in-b" style={{ animationDelay: `${n * 60}ms` }}>
              {i.href ? (
                <Link href={i.href} className={cn("group flex items-start gap-3 rounded-2xl border p-3.5 transition-colors hover:border-encre", TONE[i.tone])}>
                  {body}
                </Link>
              ) : (
                <div className={cn("flex items-start gap-3 rounded-2xl border p-3.5", TONE[i.tone])}>{body}</div>
              )}
            </li>
          );
        })}
        <li>
          <ReportProblemCard compact />
        </li>
      </ul>
      {list.some((i) => i.id === "french-docs" || i.id === "translate") && <p className="mt-3 text-[12px] text-graphite">{t("insights.rules")}</p>}
    </section>
  );
}
