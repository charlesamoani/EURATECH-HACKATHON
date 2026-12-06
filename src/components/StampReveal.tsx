"use client";
import { cn } from "@/lib/cn";

/**
 * The single orchestrated motion: a French word is stamped, a highlighter
 * sweeps and the plain words appear beneath. Reduced motion: same content, no animation.
 */
export function StampReveal({
  french,
  plain,
  caption,
  size = "xl",
  dark = true,
  play = true,
  className,
}: {
  french: string;
  plain: string;
  caption?: React.ReactNode;
  size?: "md" | "lg" | "xl";
  dark?: boolean;
  play?: boolean;
  className?: string;
}) {
  const text = { md: "text-3xl sm:text-4xl", lg: "text-4xl sm:text-5xl", xl: "text-5xl sm:text-7xl" }[size];
  // Long words (casier judiciaire, attestation d'hébergement) shrink to fit the card instead of
  // breaking mid-word: the longest word, plus the stamp's padding, must fit the container width.
  const longest = Math.max(1, ...french.split(/\s+/).map((w) => w.length));
  const fit = `min(1em, calc((100cqw - 40px) / ${(longest * 0.72 + 1.2).toFixed(2)}))`;
  return (
    <div className={cn("@container flex w-full flex-col items-center text-center", className)}>
      <div className={cn("relative max-w-full", text)}>
        <span
          className={cn("stamp uppercase", dark ? "text-encre-clair" : "text-encre", play && "anim-stamp")}
          style={{ fontSize: fit }}
          aria-label={french}
        >
          {french}
        </span>
        {play && (
          <span
            aria-hidden
            className={cn("anim-ink pointer-events-none absolute inset-[-14px] rounded-2xl border-4", dark ? "border-encre-clair" : "border-encre")}
          />
        )}
      </div>
      <p className={cn("mt-7 font-display font-bold", size === "md" ? "text-xl" : "text-2xl sm:text-3xl", dark ? "text-white" : "text-nuit", play && "anim-rise delay-3")}>
        <span className="mr-2 opacity-70" aria-hidden>
          ≈
        </span>
        <span className={cn("highlight", play && "highlight-sweep delay-3")}>{plain}</span>
      </p>
      {caption && <div className={cn("mt-3 text-[15px]", dark ? "text-encre-clair" : "text-graphite", play && "anim-rise delay-4")}>{caption}</div>}
    </div>
  );
}
