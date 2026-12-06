import { cn } from "@/lib/cn";

/** Tampon, Cachet's rubber-stamp guide. Original drawing. */
export function Mascot({ size = 56, className, mood = "happy" }: { size?: number; className?: string; mood?: "happy" | "cheer" }) {
  return (
    <svg width={size} height={size * 1.125} viewBox="0 0 64 72" className={cn("overflow-visible", className)} aria-hidden>
      <ellipse cx="32" cy="69" rx="22" ry="3" fill="var(--nuit)" opacity="0.12" />
      <circle cx="32" cy="11" r="9" fill="var(--nuit)" />
      <circle cx="29" cy="8" r="2.5" fill="#fff" opacity="0.35" />
      <rect x="26" y="17" width="12" height="11" rx="3" fill="var(--nuit)" />
      <rect x="9" y="25" width="46" height="31" rx="11" fill="var(--encre)" />
      <rect x="13" y="28" width="14" height="4" rx="2" fill="#fff" opacity="0.25" />
      <g className="mascot-eyes">
        <circle cx="24" cy="39" r="5.2" fill="#fff" />
        <circle cx="40" cy="39" r="5.2" fill="#fff" />
        <circle cx="25" cy="40" r="2.5" fill="var(--nuit)" />
        <circle cx="41" cy="40" r="2.5" fill="var(--nuit)" />
      </g>
      <circle cx="17" cy="47" r="2.6" fill="var(--rouge)" opacity="0.35" />
      <circle cx="47" cy="47" r="2.6" fill="var(--rouge)" opacity="0.35" />
      {mood === "cheer" ? (
        <path d="M26 46.5q6 6 12 0z" fill="var(--nuit)" />
      ) : (
        <path d="M27 47q5 4 10 0" stroke="var(--nuit)" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      )}
      <rect x="5" y="55" width="54" height="11" rx="4" fill="var(--rouge)" />
      <rect x="5" y="58.5" width="54" height="3" fill="#fff" opacity="0.9" />
    </svg>
  );
}
