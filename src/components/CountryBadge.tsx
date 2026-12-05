import { cn } from "@/lib/cn";

/** Country code badge (flag emoji do not render on every system). */
export function CountryBadge({ code, className, dark }: { code: string; className?: string; dark?: boolean }) {
  return (
    <span
      className={cn(
        "inline-grid h-7 min-w-9 place-items-center rounded-md px-1 font-display text-[13px] font-extrabold",
        dark ? "bg-white/10 text-on-dark-soft" : "bg-grid-line text-ink",
        className,
      )}
      aria-hidden
    >
      {code.toUpperCase()}
    </span>
  );
}
