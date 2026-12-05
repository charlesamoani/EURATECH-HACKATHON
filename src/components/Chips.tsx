"use client";
import { AlertTriangle, Check, CircleHelp, ExternalLink, X, Clock, Flame } from "lucide-react";
import type { EquivalentStatus, ShownFact, Urgency, Verdict } from "@/lib/contracts";
import { cn } from "@/lib/cn";
import { useT, useToday } from "@/store/hooks";
import { formatChecked, isStale, factDisplay } from "@/lib/facts";
import { daysBetween } from "@/lib/journey/dates";

/** Status is never colour alone: icon + word + colour. */
const VERDICT = {
  GREEN: { cls: "bg-ok-bg text-ok", Icon: Check },
  AMBER: { cls: "bg-warn-bg text-warn", Icon: AlertTriangle },
  RED: { cls: "bg-bad-bg text-bad", Icon: X },
  GREY: { cls: "bg-none-bg text-none", Icon: CircleHelp },
} as const;

export function StatusChip({ verdict, className }: { verdict: Verdict; className?: string }) {
  const t = useT();
  const { cls, Icon } = VERDICT[verdict];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-bold", cls, className)}>
      <Icon size={14} strokeWidth={3} aria-hidden />
      {t(`verdict.${verdict}`)}
    </span>
  );
}

export function EqStatusChip({ status }: { status: EquivalentStatus }) {
  const t = useT();
  const map = {
    sourced: { cls: "bg-ok-bg text-ok", Icon: Check },
    draft: { cls: "bg-warn-bg text-warn", Icon: AlertTriangle },
    none: { cls: "bg-none-bg text-none", Icon: X },
  }[status];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold", map.cls)}>
      <map.Icon size={12} strokeWidth={3} aria-hidden />
      {t(`chip.${status}`)}
    </span>
  );
}

export function SourceChip({ fact, compact }: { fact: ShownFact; compact?: boolean }) {
  const t = useT();
  const today = useToday();
  const stale = isStale(fact, today);
  const value = factDisplay(fact);
  return (
    <a
      href={fact.sourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="group inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg border border-brume bg-white px-2.5 py-1.5 text-[13px] text-graphite hover:border-encre-clair"
    >
      {value && !compact && <span className="font-bold text-nuit">{value}</span>}
      <span className="inline-flex items-center gap-1 text-encre underline-offset-2 group-hover:underline">
        {fact.sourceLabel ?? new URL(fact.sourceUrl).hostname}
        <ExternalLink size={12} aria-hidden />
      </span>
      <span className="text-none">{t("source.checked", { date: formatChecked(fact.checkedOn) })}</span>
      {fact.confidence !== "official" && <span className="font-semibold text-warn">{t("source.official")}</span>}
      {stale && <span className="font-semibold text-bad">{t("source.stale")}</span>}
    </a>
  );
}

export function urgencyLabel(u: Urgency, dueDate?: string): "on_track" | "soon" | "overdue" | "hard_soon" {
  if (u === "none") return "on_track";
  return u;
}

export function DueChip({ dueDate, urgency, className }: { dueDate?: string; urgency: Urgency; className?: string }) {
  const t = useT();
  const today = useToday();
  if (!dueDate) return null;
  const left = daysBetween(today, dueDate);
  const cls =
    urgency === "overdue" ? "bg-bad-bg text-bad" : urgency === "hard_soon" ? "bg-bad-bg text-bad" : urgency === "soon" ? "bg-warn-bg text-warn" : "bg-ok-bg text-ok";
  const Icon = urgency === "overdue" ? X : urgency === "hard_soon" ? Flame : urgency === "soon" ? Clock : Check;
  const days = left < 0 ? t("days.late", { n: -left }) : left === 0 ? t("days.today") : t("days.left", { n: left });
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-bold", cls, className)}>
      <Icon size={13} strokeWidth={3} aria-hidden />
      <span>{t(`status.${urgencyLabel(urgency)}`)}</span>
      <span className="font-semibold opacity-80">· {days}</span>
    </span>
  );
}

/** A French term as a small stamped chip. */
export function StampChip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex -rotate-2 items-center rounded-md border-2 border-encre px-1.5 py-px font-display text-[0.8em] font-extrabold tracking-wide text-encre",
        className,
      )}
    >
      {children}
    </span>
  );
}
