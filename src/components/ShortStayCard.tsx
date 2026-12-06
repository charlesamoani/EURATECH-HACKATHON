"use client";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { HandOffBlock } from "./HandOffBlock";
import { getFact, factDisplay } from "@/lib/facts";
import { cn } from "@/lib/cn";
import { Pictogram } from "./Pictogram";

const OPTIONS = [
  { id: "study", label: "I want to study", icon: "school", url: "https://france-visas.gouv.fr/web/france-visas/etudes" },
  { id: "work", label: "I want to work", icon: "laptop", url: "https://france-visas.gouv.fr/web/france-visas/travail-salarie" },
  { id: "family", label: "My family lives in France", icon: "people", url: "https://france-visas.gouv.fr/web/france-visas/famille-de-francais" },
  { id: "here", label: "I am already in France on a short stay", icon: "plane", url: "" },
] as const;

/** Decision card for short-to-long. States the principle and hands off; never a verdict. */
export function ShortStayCard() {
  const [pick, setPick] = useState<(typeof OPTIONS)[number]["id"] | null>(null);
  const f = getFact("shortstay.principle")!;
  const chosen = OPTIONS.find((o) => o.id === pick);
  return (
    <section className="mx-auto max-w-xl space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => setPick(o.id)}
            aria-pressed={pick === o.id}
            className={cn(
              "flex flex-col items-start gap-2 rounded-[var(--radius-card)] border-2 bg-white p-4 text-left font-semibold text-nuit",
              pick === o.id ? "border-encre" : "border-brume hover:border-encre-clair",
            )}
          >
            <Pictogram name={o.icon} size={36} />
            {o.label}
          </button>
        ))}
      </div>
      {chosen && (
        <div className="anim-rise rounded-[var(--radius-card)] border border-brume bg-white p-5">
          <p className="text-lg text-nuit">
            A stay beyond {factDisplay(f)} usually needs a long-stay visa (type D), applied for at a French consulate. Exceptions depend on each case.
          </p>
          {chosen.url ? (
            <a href={chosen.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-1 font-semibold text-encre hover:underline">
              Read the France-Visas page <ExternalLink size={14} aria-hidden />
            </a>
          ) : (
            <div className="mt-4">
              <HandOffBlock />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
