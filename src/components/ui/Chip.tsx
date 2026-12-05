import { Check } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** A rectangular choice chip. Pressed state is announced with aria-pressed and shown with a tick, not colour alone. */
export function Chip({ pressed = false, className, children, ...rest }: ComponentProps<"button"> & { pressed?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-sm border-2 px-3 text-[16px] font-semibold transition-colors duration-[var(--dur-feedback)]",
        pressed ? "border-encre bg-encre text-white" : "border-field-line bg-sheet text-ink hover:border-ink",
        className,
      )}
      {...rest}
    >
      {pressed && <Check size={16} strokeWidth={3} aria-hidden />}
      {children}
    </button>
  );
}
