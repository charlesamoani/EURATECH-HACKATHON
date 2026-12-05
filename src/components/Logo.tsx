import { brand } from "@/config/brand";
import { cn } from "@/lib/cn";

/** The seal: dashed ring, solid disc, white check. The only round shape in the product. */
export function LogoMark({ size = 32, dark }: { size?: number; dark?: boolean }) {
  const c = dark ? "var(--sheet)" : "var(--encre)";
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden focusable="false">
      <circle cx="20" cy="20" r="17.5" fill="none" stroke={c} strokeWidth="2.5" strokeDasharray="3 2.4" />
      <circle cx="20" cy="20" r="12.5" fill={c} />
      <path d="M14.5 20.5l3.8 3.8 7.4-8.3" stroke={dark ? "var(--ink)" : "var(--sheet)"} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ dark, className }: { dark?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark dark={dark} />
      <span className={cn("font-display text-[22px] font-extrabold tracking-tight", dark ? "text-white" : "text-ink")}>{brand.name}</span>
    </span>
  );
}
