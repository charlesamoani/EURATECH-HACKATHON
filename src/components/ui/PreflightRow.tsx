"use client";
import { useEffect, useState } from "react";
import { AlertTriangle, Check, CircleHelp, FileText, OctagonAlert } from "lucide-react";
import { cn } from "@/lib/cn";

export type PreflightStatus = "pending" | "ok" | "warn" | "unreadable" | "bad";

const S: Record<Exclude<PreflightStatus, "pending">, { cls: string; Icon: typeof Check }> = {
  ok: { cls: "text-ok", Icon: Check },
  warn: { cls: "text-warn", Icon: AlertTriangle },
  unreadable: { cls: "text-ink-mute", Icon: CircleHelp },
  bad: { cls: "text-bad", Icon: OctagonAlert },
};

/**
 * One Pre-Flight row. It starts grey and resolves to its status after `index` x 80 ms,
 * so a list resolves one row after another. Under reduced motion it resolves at once.
 */
export function PreflightRow({
  title,
  status,
  label,
  pendingLabel,
  note,
  index = 0,
  action,
}: {
  title: string;
  status: PreflightStatus;
  label: string;
  pendingLabel: string;
  note?: string;
  index?: number;
  action?: React.ReactNode;
}) {
  const [shown, setShown] = useState(status === "pending" ? "pending" : "hold");
  useEffect(() => {
    if (status === "pending") return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(() => setShown("done"), reduce ? 0 : 120 + index * 80);
    return () => window.clearTimeout(id);
  }, [status, index]);
  const resolved = status !== "pending" && shown === "done";
  const s = resolved ? S[status as Exclude<PreflightStatus, "pending">] : null;
  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-2 border-b border-rule px-4 py-4 last:border-b-0 sm:px-5">
      <FileText size={22} className="mt-0.5 shrink-0 text-ink-mute" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-bold text-ink">{title}</p>
        {resolved && note && <p className="anim-resolve mt-0.5 text-[15px] text-ink-soft">{note}</p>}
      </div>
      <p className={cn("flex min-h-7 items-center gap-1.5 text-[16px] font-bold", s ? cn("anim-resolve", s.cls) : "text-ink-mute")} aria-live="polite">
        {s ? <s.Icon size={18} strokeWidth={2.75} aria-hidden /> : <span aria-hidden className="size-3 rounded-sm bg-rule" />}
        {resolved ? label : pendingLabel}
      </p>
      {action && <div className="basis-full pl-[38px]">{action}</div>}
    </li>
  );
}
