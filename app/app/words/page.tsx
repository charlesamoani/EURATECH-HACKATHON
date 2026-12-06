"use client";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Check, Minus, ArrowRight } from "lucide-react";
import { Suspense } from "react";
import { useAppStore } from "@/store/useAppStore";
import { pickCopy, useMode, useT } from "@/store/hooks";
import { TermExample } from "@/components/TermLink";
import { countryPacks, glossary } from "@/lib/content";
import { lookup, suggest, type LookupResult } from "@/lib/words/lookup";
import { countryName } from "@/lib/countries";
import { EqStatusChip, StampChip } from "@/components/Chips";
import { StampReveal } from "@/components/StampReveal";
import { CountryBadge } from "@/components/CountryBadge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { fetchRuntimeConfig } from "@/lib/upload";
import { explainAvailable, fallbackEntries, requestExplanation, type ExplainOutcome } from "@/lib/words/explain";
import { UnknownWordPanel, type UnknownWordState } from "@/components/UnknownWord";

function ResultCard({ result, country, play, onPick }: { result: LookupResult; country: string; play: boolean; onPick: (fr: string) => void }) {
  const t = useT();
  const mode = useMode();
  const lang = useAppStore((s) => s.profile?.language ?? "en");
  const [ai, setAi] = useState<UnknownWordState>({ phase: "idle" });
  const cName = countryName(country, lang);

  if (result.kind === "unknown") {
    const ask = async () => {
      setAi({ phase: "loading" });
      // Skip the request when the server says AI explanations are off: no failed call, same notice.
      const cfg = await fetchRuntimeConfig().catch(() => null);
      const outcome: ExplainOutcome = explainAvailable(cfg) ? await requestExplanation(result.query, lang) : { kind: "off" };
      setAi({ phase: "done", outcome });
    };
    return (
      <UnknownWordPanel
        query={result.query}
        state={ai}
        entries={fallbackEntries(result.query, glossary, countryPacks, country)}
        plainOf={(e) => pickCopy(e.term.plain, mode)}
        onAsk={ask}
        onPick={onPick}
        labels={{
          notInList: t("words.notinlist"),
          ask: t("words.ask"),
          aiLabel: t("words.ai"),
          off: t("words.aioff"),
          offHint: t("words.aioff.d"),
          failed: t("words.aifail"),
          closest: t("words.fallback"),
          closestIn: (local) => t("words.closestpair", { country: cName, local }),
        }}
      />
    );
  }

  const term = result.term;
  // lookup() only returns "equivalent" when there is a local name to show.
  const eq = result.kind === "equivalent" || result.kind === "related" ? result.equivalent : undefined;
  const hasEq = !!eq;

  return (
    <article className="overflow-hidden rounded-2xl border border-brume bg-white">
      <div className="guilloche bg-nuit px-6 py-10">
        <StampReveal
          key={term.id + String(play)}
          play={play}
          french={term.fr}
          plain={hasEq ? eq!.local.split(" (")[0] : pickCopy(term.plain, "guided").split(".")[0]}
          caption={hasEq ? t("words.closest", { country: cName }) : undefined}
          size="lg"
        />
      </div>
      <div className="space-y-5 p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-none">{t("words.original")}</p>
            <p className="mt-1 font-display text-xl font-bold">
              <StampChip>{term.fr}</StampChip>
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-none">{t("words.plain")}</p>
            <p className="mt-1 text-[17px] text-nuit">{pickCopy(term.plain, mode)}</p>
          </div>
        </div>
        <TermExample term={term} className="text-[15px]" />

        {eq ? (
          <div className="rounded-[var(--radius-card)] bg-papier p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-graphite">{result.kind === "related" ? t("words.closest.via", { country: cName, term: result.via.fr }) : t("words.closest", { country: cName })}</p>
              <EqStatusChip status={eq.status} />
            </div>
            <p className="mt-1 font-display text-2xl font-bold text-nuit">{eq.local}</p>
            <p className="mt-1 text-sm text-none">{t("step.closest")}</p>
            {result.kind === "related" && (
              <p className="mt-2 text-[15px] text-graphite" data-testid="via-note">
                {t("words.via", { term: term.fr, via: result.via.fr })}
              </p>
            )}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-ok">
                  <Check size={14} strokeWidth={3} aria-hidden /> {t("words.same")}
                </h3>
                <ul className="mt-2 space-y-1.5 text-[15px] text-nuit">
                  {eq.same.length ? eq.same.map((s) => <li key={s}>{s}</li>) : <li className="text-none">—</li>}
                </ul>
              </div>
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-warn">
                  <Minus size={14} strokeWidth={3} aria-hidden /> {t("words.different")}
                </h3>
                <ul className="mt-2 space-y-1.5 text-[15px] text-nuit">
                  {eq.differences.length ? eq.differences.map((s) => <li key={s}>{s}</li>) : <li className="text-none">—</li>}
                </ul>
              </div>
            </div>
            <p className="mt-4 text-sm text-none">{eq.reviewedBy ? t("words.checkedby", { name: eq.reviewedBy }) : t("words.notreviewed", { country: cName })}</p>
          </div>
        ) : (
          <div className="rounded-[var(--radius-card)] bg-papier p-5" data-testid="no-equivalent">
            <p className="text-lg text-nuit">{t("words.noeq", { country: cName })}</p>
            {result.kind === "glossary" && result.note && <p className="mt-2 text-[15px] text-graphite">{result.note}</p>}
          </div>
        )}
        {term.note && term.redFlag && <p className="rounded-lg bg-bad-bg p-3 font-semibold text-bad">{term.note}</p>}
      </div>
    </article>
  );
}

function WhoDoesWhat({ country }: { country: string }) {
  const t = useT();
  const pack = countryPacks[country];
  const lang = useAppStore((s) => s.profile?.language ?? "en");
  if (!pack) return null;
  return (
    <section aria-labelledby="who" className="overflow-hidden rounded-2xl border border-brume bg-white">
      <div className="p-5 sm:p-6">
        <h2 id="who" className="font-display text-2xl font-bold">
          {t("words.who")}
        </h2>
        <p className="mt-1 text-graphite">{t("words.who.d")}</p>
      </div>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[560px] text-left">
          <thead className="bg-papier text-sm text-graphite">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">France</th>
              <th scope="col" className="px-5 py-3 font-semibold">{t("words.does")}</th>
              <th scope="col" className="px-5 py-3 font-semibold">{countryName(country, lang)}</th>
              <th scope="col" className="px-5 py-3 font-semibold">
                <span className="sr-only">{t("words.status")}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brume">
            {pack.levels.map((l, i) => (
              <tr key={l.fr}>
                <th scope="row" className="px-5 py-3.5 font-display font-bold text-nuit">
                  <span className="mr-2 inline-grid size-6 place-items-center rounded-full bg-brume text-xs text-encre">{i + 1}</span>
                  {l.fr}
                </th>
                <td className="px-5 py-3.5 text-[15px] text-graphite">{l.role}</td>
                <td className="px-5 py-3.5 font-semibold text-nuit">{l.local}</td>
                <td className="px-5 py-3.5">
                  <EqStatusChip status={l.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pack.openPoints.length > 0 && (
        <p className="border-t border-brume bg-warn-bg/60 px-5 py-3 text-sm text-warn">{t("words.notreviewed", { country: countryName(country, lang) })}</p>
      )}
    </section>
  );
}

function WordsInner() {
  const t = useT();
  const params = useSearchParams();
  const profile = useAppStore((s) => s.profile)!;
  const recent = useAppStore((s) => s.recentWords);
  const addRecent = useAppStore((s) => s.addRecentWord);
  const [q, setQ] = useState(params.get("q") ?? "");
  const [submitted, setSubmitted] = useState(params.get("q") ?? "");
  const [play, setPlay] = useState(false);
  const country = profile.nationality;
  const cName = countryName(country, profile.language);
  const pack = countryPacks[country];

  const result = useMemo(() => (submitted ? lookup(submitted, country, glossary, countryPacks) : null), [submitted, country]);
  const sugg = useMemo(() => suggest(q, glossary), [q]);

  useEffect(() => {
    if (result && result.kind !== "unknown") addRecent(result.term.fr);
  }, [result, addRecent]);

  const run = (term: string) => {
    setQ(term);
    setSubmitted(term);
    setPlay(true);
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{t("words.title")}</h1>
      </header>

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) run(q.trim());
        }}
        className="relative"
      >
        <label htmlFor="wq" className="sr-only">
          {t("words.search")}
        </label>
        <Search size={22} className="absolute left-4 top-[30px] -translate-y-1/2 text-none" aria-hidden />
        <input
          id="wq"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("words.search")}
          autoComplete="off"
          className="h-[60px] w-full rounded-2xl border-2 border-brume bg-white pl-12 pr-32 text-lg text-nuit shadow-[0_10px_30px_-20px_rgba(14,16,51,.4)] outline-none placeholder:text-none focus:border-encre"
        />
        <button type="submit" className={cn(buttonVariants(), "absolute right-2 top-2")}>
          {t("words.title")} <ArrowRight size={16} aria-hidden />
        </button>
        {q && sugg.length > 0 && q !== submitted && (
          <ul className="mt-2 flex flex-wrap gap-2" aria-label="Suggestions">
            {sugg.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => run(s.fr)} className="min-h-10 rounded-full border border-brume bg-white px-3 text-[15px] font-semibold text-nuit hover:border-encre">
                  {s.fr}
                </button>
              </li>
            ))}
          </ul>
        )}
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-6" aria-live="polite">
          {result ? (
            <ResultCard key={submitted} result={result} country={country} play={play} onPick={run} />
          ) : (
            <div className="rounded-2xl border border-brume bg-white p-6">
              <p className="text-lg text-graphite">{t("words.search")}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {["Ameli", "préfecture", "mairie", "CAF", "titre de séjour", "RIB"].map((w) => (
                  <button key={w} type="button" onClick={() => run(w)} className="min-h-11 rounded-full bg-papier px-4 font-semibold text-nuit hover:bg-brume">
                    {w}
                  </button>
                ))}
              </div>
            </div>
          )}
          <WhoDoesWhat country={country} />
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl bg-nuit p-5 text-white">
            <p className="text-sm font-semibold text-encre-clair">{t("words.home")}</p>
            <div className="mt-2 flex items-center gap-3">
              <CountryBadge code={country} dark className="h-10 min-w-12 text-base" />
              <span className="font-display text-xl font-bold text-white">{cName}</span>
            </div>
            <p className="mt-3 text-sm text-white/75">{pack ? t("words.pairs", { n: pack.entries.length, s: pack.entries.filter((e) => e.status === "sourced").length }) : t("onb.q3.nopack")}</p>
          </section>
          {recent.length > 0 && (
            <section className="rounded-2xl border border-brume bg-white p-5">
              <h2 className="text-sm font-bold uppercase tracking-wide text-none">{t("words.recent")}</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {recent.map((w) => (
                  <li key={w}>
                    <button type="button" onClick={() => run(w)} className="min-h-10 rounded-full bg-papier px-3 text-[15px] font-semibold text-nuit hover:bg-brume">
                      {w}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function WordsPage() {
  return (
    <Suspense>
      <WordsInner />
    </Suspense>
  );
}
