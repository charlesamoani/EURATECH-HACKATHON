import { cn } from "@/lib/cn";

/** One progress ring. The fill animates when the value changes (off under reduced motion). */
export function ProgressRing({ value, total, size = 64, stroke = 6, label, onDark }: { value: number; total: number; size?: number; stroke?: number; label: string; onDark?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = total ? Math.min(1, value / total) : 0;
  return (
    <div className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={onDark ? "var(--panel-line)" : "var(--grid-line)"} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={onDark ? "var(--sheet)" : "var(--encre)"}
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset 600ms var(--motion-ease)" }}
        />
      </svg>
      <span aria-hidden className={cn("absolute font-display font-extrabold leading-none", onDark ? "text-white" : "text-ink")} style={{ fontSize: size * 0.27 }}>
        {value}
        <span className={onDark ? "text-on-dark-soft" : "text-ink-mute"} style={{ fontSize: size * 0.17 }}>
          /{total}
        </span>
      </span>
    </div>
  );
}
