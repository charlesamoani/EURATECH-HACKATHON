/**
 * The panel for a word that is not in the list we use. Presentational only:
 * labels and actions come in as props, so it renders the same in tests.
 */
import { BookOpen, Info, Sparkles } from "lucide-react";
import type { ExplainOutcome, FallbackEntry } from "@/lib/words/explain";
import { cn } from "@/lib/cn";
import { buttonVariants } from "./ui/button";

export type UnknownWordLabels = {
  notInList: string;
  ask: string;
  aiLabel: string;
  off: string;
  offHint: string;
  failed: string;
  closest: string;
  closestIn: (localName: string) => string;
};

export type UnknownWordState = { phase: "idle" } | { phase: "loading" } | { phase: "done"; outcome: ExplainOutcome };

export function UnknownWordPanel({
  query,
  state,
  entries,
  labels,
  plainOf,
  onAsk,
  onPick,
}: {
  query: string;
  state: UnknownWordState;
  entries: FallbackEntry[];
  labels: UnknownWordLabels;
  plainOf: (e: FallbackEntry) => string;
  onAsk?: () => void;
  onPick?: (fr: string) => void;
}) {
  const outcome = state.phase === "done" ? state.outcome : null;
  const showFallback = outcome?.kind === "off" || outcome?.kind === "error";
  return (
    <div className="rounded-2xl border border-dashed border-brume bg-white p-6" data-testid="unknown-word">
      <p className="font-display text-2xl font-bold">“{query}”</p>
      <p className="mt-2 text-graphite">{labels.notInList}</p>

      {state.phase === "idle" && onAsk && (
        <button type="button" onClick={onAsk} className={cn(buttonVariants({ variant: "secondary" }), "mt-4")}>
          <Sparkles size={16} aria-hidden /> {labels.ask}
        </button>
      )}
      {state.phase === "loading" && (
        <p className="mt-4 text-graphite" role="status">
          …
        </p>
      )}
      {outcome?.kind === "ok" && (
        <div className="mt-4 rounded-lg bg-warn-bg p-4">
          <p className="text-sm font-bold text-warn">{labels.aiLabel}</p>
          <p className="mt-1 text-nuit">{outcome.text}</p>
        </div>
      )}

      {outcome?.kind === "off" && (
        <p role="status" className="mt-4 flex items-start gap-2 rounded-lg border border-encre-clair/50 bg-encre/5 p-3 text-nuit" data-testid="ai-off">
          <Info size={18} className="mt-0.5 shrink-0 text-encre" aria-hidden />
          <span>
            <span className="font-semibold">{labels.off}</span> {labels.offHint}
          </span>
        </p>
      )}
      {outcome?.kind === "error" && (
        <p role="status" className="mt-4 rounded-lg bg-none-bg p-3 text-nuit">
          {labels.failed}
        </p>
      )}

      {showFallback && (
        <div className="mt-5" data-testid="glossary-fallback">
          <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-graphite">
            <BookOpen size={15} aria-hidden /> {labels.closest}
          </p>
          <ul className="mt-3 grid gap-2">
            {entries.map((e) => (
              <li key={e.term.id}>
                <button
                  type="button"
                  onClick={() => onPick?.(e.term.fr)}
                  className="w-full rounded-xl border border-brume bg-papier p-3 text-left transition-colors hover:border-encre"
                >
                  <span className="block font-display text-lg font-bold text-nuit">{e.term.fr}</span>
                  <span className="mt-0.5 block text-[15px] text-graphite">{plainOf(e)}</span>
                  {e.equivalent && <span className="mt-1 block text-[14px] font-semibold text-encre">{labels.closestIn(e.equivalent.local)}</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
