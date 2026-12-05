"use client";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Check, Minus, Sparkles, ArrowRight } from "lucide-react";
import { Suspense } from "react";
import { useAppStore } from "@/store/useAppStore";
import { pickCopy, useMode, useT } from "@/store/hooks";
import { countryPacks, glossary } from "@/lib/content";
import { lookup, suggest, type LookupResult } from "@/lib/words/lookup";
import { countryName } from "@/lib/countries";
import { EqStatusChip, StampChip } from "@/components/Chips";
import { StampReveal } from "@/components/StampReveal";
import { CountryBadge } from "@/components/CountryBadge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";

function ResultCard({ result, country, play }: { result: LookupResult; country: string; play: boolean }) {
  const t = useT();
  const mode = useMode();
  const lang = useAppStore((s) => s.profile?.language ?? "en");
  const [ai, setAi] = useState<{ state: "idle" | "loading" | "ok" | "fail"; text?: string }>({ state: "idle" });
  const cName = countryName(country, lang);

  if (result.kind === "unknown") {
    const ask = async () => {
      setAi({ state: "loading" });
      try {
        const r = await fetch("/api/explain", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ term: result.query, language: lang }) });
        const j = await r.json();
        setAi(r.ok ? { state: "ok", text: j.plain } : { state: "fail" });
      } catch {
        setAi({ state: "fail" });
      }
    };
    return (
      <div className="rounded-2xl border border-dashed border-brume bg-white p-6">
        <p className="font-display text-2xl font-bold">“{result.query}”</p>
        <p className="mt-2 text-graphite">This word is not in our checked list.</p>
        {ai.state === "idle" && (
          <button type="button" onClick={ask} className={cn(buttonVariants({ variant: "secondary" }), "mt-4")}>
            <Sparkles size={16} aria-hidden /> {t("words.ask")}
          </button>
        )}
        {ai.state === "loading" && <p className="mt-4 text-graphite">…</p>}
        {ai.state === "ok" && (
          <div className="mt-4 rounded-lg bg-warn-bg p-4">
            <p className="text-sm font-bold text-warn">{t("words.ai")}</p>
            <p className="mt-1 text-nuit">{ai.text}</p>
          </div>
        )}
        {ai.state === "fail" && <p className="mt-4 rounded-lg bg-none-bg p-3 text-nuit">{t("words.aifail")}</p>}
      </div>
    );
  }

  const term = result.term;
  const eq = result.kind === "equivalent" ? result.equivalent : undefined;
  const hasEq = eq && eq.status !== "none";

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
            <p className="text-sm font-semibold text-none">Plain words</p>
            <p className="mt-1 text-[17px] text-nuit">{pickCopy(term.plain, mode)}</p>
          </div>
        </div>

        {eq ? (
          <div className="rounded-[var(--radius-card)] bg-papier p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-graphite">{t("words.closest", { country: cName })}</p>
              <EqStatusChip status={eq.status} />
            </div>
            {hasEq ? (
              <>
                <p className="mt-1 font-display text-2xl font-bold text-nuit">{eq.local}</p>
                <p className="mt-1 text-sm text-none">{t("step.closest")}</p>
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
              </>
            ) : (
              <p className="mt-2 text-lg text-nuit">{t("words.noeq")}</p>
            )}
            <p className="mt-4 text-sm text-none">{eq.reviewedBy ? t("words.checkedby", { name: eq.reviewedBy }) : t("words.notreviewed", { country: cName })}</p>
          </div>
        ) : (
          <p className="rounded-[var(--radius-card)] bg-papier p-5 text-lg text-nuit">{t("words.noeq")}</p>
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
              <th scope="col" className="px-5 py-3 font-semibold">Does</th>
              <th scope="col" className="px-5 py-3 font-semibold">{countryName(country, lang)}</th>
              <th scope="col" className="px-5 py-3 font-semibold">
                <span className="sr-only">Status</span>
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
            <ResultCard result={result} country={country} play={play} />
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
            <p className="mt-3 text-sm text-white/75">{pack ? `${pack.entries.length} pairs · ${pack.entries.filter((e) => e.status === "sourced").length} sourced` : t("onb.q3.nopack")}</p>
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
