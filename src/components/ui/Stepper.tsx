import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

/** A numbered stepper for a real sequence. The current item is marked in words for screen readers. */
export function Stepper({ items, current = 0, doneUpTo = -1, className, currentLabel = "Current step" }: { items: React.ReactNode[]; current?: number; doneUpTo?: number; className?: string; currentLabel?: string }) {
  return (
    <ol className={cn("relative", className)}>
      {items.map((it, i) => {
        const done = i <= doneUpTo;
        const now = i === current && !done;
        return (
          <li key={i} className="relative flex gap-4 pb-5 last:pb-0" aria-current={now ? "step" : undefined}>
            {i < items.length - 1 && <span aria-hidden className="absolute left-[19px] top-11 bottom-1 w-0.5 bg-rule" />}
            <span
              className={cn(
                "relative z-[1] grid size-10 shrink-0 place-items-center rounded-sm border-2 font-display text-[18px] font-extrabold",
                done ? "border-ok bg-ok text-white" : now ? "border-encre bg-encre text-white" : "border-field-line bg-sheet text-ink",
              )}
            >
              {done ? <Check size={20} strokeWidth={3} aria-hidden /> : i + 1}
            </span>
            <div className="min-w-0 flex-1 pt-1.5 text-[17px] text-ink">
              {now && <span className="sr-only">{currentLabel}: </span>}
              {it}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
