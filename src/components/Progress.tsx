"use client";
import { cn } from "@/lib/cn";
import type { Phase } from "@/lib/contracts";
import { useT } from "@/store/hooks";
import { Check } from "lucide-react";

export function ProgressRing({ value, total, size = 64, stroke = 7, label, dark }: { value: number; total: number; size?: number; stroke?: number; label?: string; dark?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = total ? value / total : 0;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label ?? `${value} of ${total}`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={dark ? "rgba(255,255,255,.14)" : "var(--brume)"} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={dark ? "var(--encre-clair)" : "var(--encre)"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset 600ms cubic-bezier(.4,0,.2,1)" }}
        />
      </svg>
      <span className={cn("absolute font-display font-extrabold", dark ? "text-white" : "text-nuit")} style={{ fontSize: size * 0.26 }}>
        {value}
        <span className="opacity-50" style={{ fontSize: size * 0.17 }}>/{total}</span>
      </span>
    </div>
  );
}

const PHASE_SHORT: Record<Phase, string> = { before_flight: "I", first_week: "II", first_month: "III", settling_in: "IV" };

/** One passport stamp per phase: a ring with count; filled stamp when complete. */
export function PhaseStamp({ phase, done, total, complete, size = 84 }: { phase: Phase; done: number; total: number; complete: boolean; size?: number }) {
  const t = useT();
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div
        className={cn("relative grid place-items-center rounded-full", complete && "anim-earned")}
        style={{ width: size, height: size }}
        aria-label={`${t(`phase.${phase}`)}: ${done} / ${total}`}
        role="img"
      >
        <svg width={size} height={size} className="absolute inset-0 -rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--brume)" strokeWidth={4} strokeDasharray="3 4" />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--encre)" strokeWidth={4} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - (total ? done / total : 0))} />
        </svg>
        {complete ? (
          <div className="grid h-[72%] w-[72%] -rotate-6 place-items-center rounded-full border-[3px] border-encre bg-white text-encre">
            <div className="flex flex-col items-center leading-none">
              <Check size={size * 0.2} strokeWidth={3.5} />
              <span className="mt-0.5 font-display text-[10px] font-extrabold tracking-widest">{PHASE_SHORT[phase]}</span>
            </div>
          </div>
        ) : (
          <span className="font-display text-lg font-extrabold text-nuit">
            {done}
            <span className="text-sm text-none">/{total}</span>
          </span>
        )}
      </div>
      <span className="max-w-[7rem] text-[13px] font-semibold leading-tight text-graphite">{t(`phase.${phase}`)}</span>
    </div>
  );
}
