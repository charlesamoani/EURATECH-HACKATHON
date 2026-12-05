import { brand } from "@/config/brand";
import { cn } from "@/lib/cn";

export function LogoMark({ size = 32, dark }: { size?: number; dark?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <circle cx="20" cy="20" r="17" fill="none" stroke={dark ? "var(--encre-clair)" : "var(--encre)"} strokeWidth="3" strokeDasharray="2.5 2.5" />
      <circle cx="20" cy="20" r="12" fill={dark ? "var(--encre-clair)" : "var(--encre)"} />
      <path d="M14.5 20.5l3.8 3.8 7.4-8.3" stroke={dark ? "var(--nuit)" : "#fff"} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ dark, className }: { dark?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark dark={dark} />
      <span className={cn("font-display text-[22px] font-extrabold tracking-tight", dark ? "text-white" : "text-nuit")}>{brand.name}</span>
    </span>
  );
}
