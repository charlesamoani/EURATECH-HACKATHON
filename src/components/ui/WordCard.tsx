"use client";
import { ReadAloudButton } from "../ReadAloudButton";
import { Tag } from "./Tag";
import { cn } from "@/lib/cn";

export type WordCardPair = { country: string; local: string; status: "sourced" | "draft"; same: string[]; differences: string[] } | { country: string; none: string };

/**
 * A word card: the French term large, the plain meaning in the interface language,
 * the pair in the person's country (same and different), one example and read-aloud.
 */
export function WordCard({
  term,
  plain,
  pair,
  example,
  labels,
  className,
}: {
  term: string;
  plain: string;
  pair?: WordCardPair;
  example?: { fr: string; en: string };
  labels: { inCountry: string; same: string; different: string; example: string; status?: string; closest: string };
  className?: string;
}) {
  return (
    <article className={cn("rounded-md border border-rule bg-sheet shadow-sheet", className)}>
      <div className="border-b border-rule p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 lang="fr" className="text-[44px] leading-none sm:text-[56px]">
            {term}
          </h2>
          <ReadAloudButton text={term} lang="fr" className="min-h-11" />
        </div>
        <p className="mt-4 max-w-[60ch] text-[19px] text-ink">{plain}</p>
      </div>
      {pair && (
        <div className="border-b border-rule bg-sheet-back p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-sans text-[17px] font-bold tracking-normal text-ink">
              {labels.inCountry} · {pair.country}
            </h3>
            {"local" in pair && labels.status && <Tag tone={pair.status === "sourced" ? "ok" : "warn"}>{labels.status}</Tag>}
          </div>
          {"local" in pair ? (
            <>
              <p className="mt-2 font-display text-[28px] font-extrabold leading-tight text-ink">
                <span className="highlight">{pair.local}</span>
              </p>
              <p className="mt-1 text-[15px] text-ink-mute">{labels.closest}</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-[15px] font-bold text-ok">{labels.same}</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-[16px]">{pair.same.length ? pair.same.map((s) => <li key={s}>{s}</li>) : <li>—</li>}</ul>
                </div>
                <div>
                  <p className="text-[15px] font-bold text-warn">{labels.different}</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-[16px]">{pair.differences.length ? pair.differences.map((s) => <li key={s}>{s}</li>) : <li>—</li>}</ul>
                </div>
              </div>
            </>
          ) : (
            <p className="mt-2 text-[17px] text-ink-soft">{pair.none}</p>
          )}
        </div>
      )}
      {example && (
        <div className="p-5 sm:p-7">
          <p className="text-[15px] font-bold text-ink-mute">{labels.example}</p>
          <blockquote lang="fr" className="mt-2 border-l-4 border-rule pl-4 text-[18px] italic text-ink">
            {example.fr}
          </blockquote>
          <p className="mt-1 pl-5 text-[16px] text-ink-soft">{example.en}</p>
        </div>
      )}
    </article>
  );
}
