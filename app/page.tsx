"use client";
/**
 * Landing (docs/design-system.md section 5). The hero sheet is a form being
 * filled in: pick a country, the name is written into comb boxes, the first
 * steps rebuild for that country and the stamp lands. Rules decide what shows:
 * the translation step is struck out only when the country data says
 * certificates are issued in French; a pair shows only when it is sourced.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, FileText } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useHydrated, useLang, useT } from "@/store/hooks";
import { translate, type I18nKey } from "@/i18n";
import { Logo } from "@/components/Logo";
import { Disclaimer } from "@/components/Disclaimer";
import { Button, ButtonLink, Chip, CombBoxes, Sheet, Stamp, Tag } from "@/components/ui";
import { countryPacks, glossary } from "@/lib/content";
import { sourcedPairs } from "@/lib/words/lookup";
import { civilDocsInFrench } from "@/lib/countryDocs";
import { cn } from "@/lib/cn";

type Code = "GH" | "SN" | "CI" | "CM";
const COUNTRIES: { code: Code; name: string; lang: "en" | "fr" }[] = [
  { code: "GH", name: "Ghana", lang: "en" },
  { code: "SN", name: "Sénégal", lang: "fr" },
  { code: "CI", name: "Côte d'Ivoire", lang: "fr" },
  { code: "CM", name: "Cameroun", lang: "fr" },
];

function useJolt(trigger: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !el.animate) return;
    // The sheet jolts 5 px when the stamp hits (60% into its 620 ms landing).
    el.animate(
      [{ transform: "translateY(0)" }, { transform: "translateY(0)", offset: 0.57 }, { transform: "translateY(5px)", offset: 0.64 }, { transform: "translateY(0)", offset: 0.8 }, { transform: "translateY(0)" }],
      { duration: 620, easing: "cubic-bezier(.2,.8,.3,1)" },
    );
  }, [trigger]);
  return ref;
}

function HeroSheet({ code, setCode }: { code: Code; setCode: (c: Code) => void }) {
  const c = COUNTRIES.find((x) => x.code === code)!;
  const tl = (k: I18nKey, v?: Record<string, string>) => translate(c.lang, k, v);
  const ref = useJolt(code);
  const inFrench = civilDocsInFrench(code);
  const ameli = sourcedPairs(countryPacks[code] ?? { entries: [] } as never).find((e) => e.termId === "ameli");
  const rows: { key: string; title: I18nKey; note: I18nKey; off?: boolean }[] = [
    { key: "visa", title: "landing.sheet.r1", note: "landing.sheet.r1.n" },
    { key: "translate", title: "landing.sheet.r2", note: inFrench === true ? "landing.sheet.r2.off" : inFrench === undefined ? "landing.sheet.r2.depends" : "landing.sheet.r2.n", off: inFrench === true },
    { key: "health", title: "landing.sheet.r3", note: "landing.sheet.r3.n" },
    { key: "bank", title: "landing.sheet.r4", note: "landing.sheet.r4.n" },
  ];
  return (
    <div ref={ref} lang={c.lang} className="relative">
      <Sheet className="relative overflow-visible p-5 sm:p-8" as="section" aria-labelledby="sheet-title">
        <div className="flex items-baseline justify-between gap-3 border-b-2 border-ink pb-3">
          <h2 id="sheet-title" className="text-[28px] tracking-[-0.02em]">
            {tl("landing.sheet.title")}
          </h2>
          <span className="text-[15px] text-ink-mute" aria-hidden>
            Cachet
          </span>
        </div>

        <fieldset className="mt-5">
          <legend className="text-[17px] font-bold text-ink">{tl("landing.sheet.from")}</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {COUNTRIES.map((x) => (
              <Chip key={x.code} pressed={x.code === code} onClick={() => setCode(x.code)} lang={x.lang}>
                {x.name}
              </Chip>
            ))}
          </div>
          <CombBoxes text={c.name} className="mt-4 max-w-full" />
        </fieldset>

        <h3 className="mt-7 font-sans text-[17px] font-bold tracking-normal text-ink">{tl("landing.sheet.steps")}</h3>
        <ul className="mt-2 divide-y divide-grid-line" aria-live="polite">
          {rows.map((r) => (
            <li key={r.key} className="flex gap-3 py-3">
              <span aria-hidden className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-xs border-2", r.off ? "border-rule bg-paper" : "border-field-line bg-sheet")}>
                {r.off && <span className="h-0.5 w-3.5 bg-ink-mute" />}
              </span>
              <div className="min-w-0">
                <p className={cn("text-[17px] font-semibold leading-snug", r.off ? "text-ink-mute line-through decoration-2" : "text-ink")}>
                  {r.off && <span className="sr-only">{tl("landing.sheet.removed")}: </span>}
                  {tl(r.title)}
                </p>
                <p className={cn("mt-0.5 text-[15px]", r.off ? "font-semibold text-ink-soft" : "text-ink-mute")}>{tl(r.note)}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-4 min-h-[88px] pr-28 sm:pr-36">
          {ameli ? (
            <>
              <p className="font-display text-[22px] font-extrabold leading-tight text-ink">
                AMELI ≈ <span className="highlight">{ameli.local.split(" (")[0]}</span> {tl("landing.pair.in", { country: c.name })}
              </p>
              <p className="mt-1 text-[15px] text-ink-mute">{tl("landing.pair.closest")}</p>
            </>
          ) : (
            <p className="text-[16px] font-semibold text-ink-soft">{tl("landing.pair.pending")}</p>
          )}
        </div>
        <div className="pointer-events-none absolute bottom-6 right-5 sm:bottom-8 sm:right-8">
          <Stamp landKey={code} size="md" className="sm:text-[32px]">
            AMELI
          </Stamp>
        </div>
      </Sheet>
    </div>
  );
}

export default function Landing() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const hydrated = useHydrated();
  const hasProfile = useAppStore((s) => !!s.profile);
  const loadSample = useAppStore((s) => s.loadSample);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const [code, setCode] = useState<Code>("GH");
  const heroLang = COUNTRIES.find((x) => x.code === code)!.lang;
  const th = (k: I18nKey) => translate(heroLang, k);
  const recepisse = glossary.find((g) => g.id === "recepisse")!;
  const planHref = hydrated && hasProfile ? "/app" : "/start";

  const section = "mx-auto max-w-[var(--page-max)] px-[var(--gutter)]";
  return (
    <div className="min-h-dvh bg-paper">
      <a href="#main" className="skip-link">
        {t("skip")}
      </a>
      <header className="border-b border-rule bg-sheet">
        <div className={cn(section, "flex min-h-[72px] items-center justify-between gap-4")}>
          <Link href="/" className="rounded-sm" aria-label="Cachet">
            <Logo />
          </Link>
          <nav aria-label={t("nav.main")} className="flex items-center gap-1 sm:gap-3">
            <a href="#how" className="hidden min-h-11 items-center px-2 text-[16px] font-semibold text-ink underline-offset-4 hover:underline md:inline-flex">
              {t("landing.nav.how")}
            </a>
            <a href="#not" className="hidden min-h-11 items-center px-2 text-[16px] font-semibold text-ink underline-offset-4 hover:underline md:inline-flex">
              {t("landing.nav.not")}
            </a>
            <ButtonLink href={planHref} variant="secondary" size="sm">
              {t("landing.nav.plan")}
            </ButtonLink>
            <button
              type="button"
              onClick={() => setLanguage(lang === "en" ? "fr" : "en")}
              lang={lang === "en" ? "fr" : "en"}
              aria-label={t("landing.lang.label")}
              className="min-h-11 rounded-sm px-2 text-[16px] font-bold text-encre underline-offset-4 hover:underline"
            >
              {lang === "en" ? "FR" : "EN"}
            </button>
          </nav>
        </div>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="form-grid border-b border-rule" aria-labelledby="hero-h1">
          <div className={cn(section, "grid items-center gap-12 py-[var(--section-pad)] lg:grid-cols-[1.05fr_1fr] lg:gap-16")}>
            <div lang={heroLang}>
              <h1 id="hero-h1" className="text-[44px] leading-[0.98] tracking-[-0.035em] md:text-[64px] lg:text-[76px]">
                {th("landing.h1")}
              </h1>
              <p className="mt-6 max-w-[34em] text-[19px] leading-relaxed text-ink-soft">{th("landing.sub2")}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href={planHref}>
                  {th("landing.cta")} <ArrowRight size={20} aria-hidden />
                </ButtonLink>
                <Button
                  variant="secondary"
                  onClick={() => {
                    loadSample();
                    router.push("/app");
                  }}
                >
                  {th("landing.cta2")}
                </Button>
              </div>
              <p className="mt-5 max-w-[34em] text-[16px] text-ink-mute">{th("landing.device")}</p>
            </div>
            <HeroSheet code={code} setCode={setCode} />
          </div>
        </section>

        {/* Ink band */}
        <section id="how" className="scroll-mt-4 bg-ink text-on-dark-soft" aria-labelledby="band-h2">
          <div className={cn(section, "py-[var(--section-pad)]")}>
            <h2 id="band-h2" className="max-w-[18em] text-[36px] leading-[1.02] tracking-[-0.03em] text-white md:text-[52px]">
              {t("landing.band.h2")}
            </h2>
            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              <Panel title={t("landing.p1.t")} desc={t("landing.p1.d")}>
                <ul className="divide-y divide-grid-line text-[16px]">
                  <li className="flex items-center gap-3 py-2.5">
                    <Check size={18} className="shrink-0 text-ok" aria-hidden />
                    <span className="font-semibold text-ink">{t("landing.p1.a")}</span>
                  </li>
                  <li className="py-2.5 pl-[30px]">
                    <span className="font-semibold text-ink-mute line-through decoration-2">{t("landing.p1.b")}</span>
                    <span className="block text-[15px] text-ink-soft">{t("landing.p1.b.n")}</span>
                  </li>
                  <li className="flex items-center gap-3 py-2.5">
                    <span aria-hidden className="size-[18px] shrink-0 rounded-xs border-2 border-field-line" />
                    <span className="font-semibold text-ink">{t("landing.p1.c")}</span>
                  </li>
                </ul>
              </Panel>
              <Panel title={t("landing.p2.t")} desc={t("landing.p2.d")}>
                <p lang="fr" className="font-display text-[30px] font-extrabold leading-none text-ink">
                  {recepisse.fr}
                </p>
                <p className="mt-2 text-[16px] text-ink">{recepisse.plain.standard}</p>
                <p lang="fr" className="mt-3 border-l-4 border-rule pl-3 text-[15px] italic text-ink-soft">
                  {recepisse.example.fr}
                </p>
              </Panel>
              <Panel title={t("landing.p3.t")} desc={t("landing.p3.d")}>
                <ul className="divide-y divide-grid-line">
                  {(
                    [
                      ["landing.p3.a", "landing.p3.a.s", "ok"],
                      ["landing.p3.b", "landing.p3.b.s", "warn"],
                      ["landing.p3.c", "landing.p3.c.s", "ok"],
                    ] as const
                  ).map(([d, s, tone]) => (
                    <li key={d} className="flex items-start gap-3 py-2.5">
                      <FileText size={18} className="mt-1 shrink-0 text-ink-mute" aria-hidden />
                      <div className="min-w-0">
                        <p className="text-[16px] font-semibold text-ink">{t(d)}</p>
                        <Tag tone={tone} className="mt-1 text-[14px]">
                          {t(s)}
                        </Tag>
                      </div>
                    </li>
                  ))}
                </ul>
              </Panel>
            </div>
          </div>
        </section>

        {/* What we do not do */}
        <section id="not" className="scroll-mt-4 bg-sheet" aria-labelledby="not-h2">
          <div className={cn(section, "py-[var(--section-pad)]")}>
            <h2 id="not-h2" className="text-[36px] leading-[1.02] tracking-[-0.03em] md:text-[52px]">
              {t("landing.not.h2")}
            </h2>
            <ul className="mt-10 border-t-2 border-ink">
              {([1, 2, 3, 4] as const).map((n) => (
                <li key={n} className="grid gap-1 border-b border-rule py-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-10">
                  <p className="font-display text-[24px] font-extrabold leading-tight text-ink md:text-[28px]">{t(`landing.not.${n}.t`)}</p>
                  <p className="max-w-[60ch] text-[17px] text-ink-soft">{t(`landing.not.${n}.d`)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <Disclaimer />
    </div>
  );
}

function Panel({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <article className="flex flex-col rounded-md border border-panel-line bg-panel-dark p-5 sm:p-6">
      <div className="rounded-md bg-sheet p-4 sm:p-5">{children}</div>
      <h3 className="mt-6 text-[28px] tracking-[-0.02em] text-white">{title}</h3>
      <p className="mt-2 text-[17px] text-on-dark-soft">{desc}</p>
    </article>
  );
}
