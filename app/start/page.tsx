"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Search, Lock } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { translate, type I18nKey } from "@/i18n";
import type { JourneyId, Language, PermitNow, Profile, UiMode } from "@/lib/contracts";
import { COUNTRY_CODES, countryName, isEuEeaCh } from "@/lib/countries";
import { CountryBadge } from "@/components/CountryBadge";
import { countryPacks, facts, journeys, glossary } from "@/lib/content";
import { plan, upcomingDeadlines } from "@/lib/journey/plan";
import { addMonths, formatDate } from "@/lib/journey/dates";
import { sourcedPairs } from "@/lib/words/lookup";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { Logo } from "@/components/Logo";
import { ModePreview } from "@/components/ModePreview";
import { StampReveal } from "@/components/StampReveal";
import { Pictogram } from "@/components/Pictogram";
import { useToday } from "@/store/hooks";

type Choice = "study" | "work_after" | "short" | "protection" | "work" | "family";
type Where = "before" | "recent" | "longer";
type Draft = {
  language: Language;
  choice?: Choice;
  nationality?: string;
  where?: Where;
  arrivalDate?: string;
  permitNow?: PermitNow;
  permitExpiry?: string;
  region?: "lille" | "other";
  uiMode?: UiMode;
  largeText: boolean;
  readAloud: boolean;
};

const KEY = "cachet-onboarding";
const JOURNEY: Record<Choice, JourneyId> = {
  study: "student-arrival",
  work_after: "student-to-work",
  short: "short-to-long",
  protection: "refugee-first-steps",
  work: "worker",
  family: "family",
};
const CHOICE_ICON = { study: "school", work_after: "laptop", short: "plane", protection: "shield", work: "building", family: "people" } as const;

function OptionCard({
  selected,
  onSelect,
  title,
  desc,
  icon,
  children,
  disabled,
}: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  desc?: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "group relative flex w-full items-center gap-4 rounded-[var(--radius-card)] border-2 bg-white p-4 text-left transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0",
        selected ? "border-encre shadow-[0_10px_30px_-14px_rgba(43,47,204,.55)]" : "border-brume hover:border-encre-clair",
      )}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-bold leading-tight text-nuit">{title}</span>
        {desc && <span className="mt-0.5 block text-[15px] text-graphite">{desc}</span>}
        {children}
      </span>
      <span
        aria-hidden
        className={cn("grid size-6 shrink-0 place-items-center rounded-full border-2", selected ? "border-encre bg-encre text-white" : "border-brume")}
      >
        {selected && <Check size={14} strokeWidth={3.5} />}
      </span>
    </button>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-12 w-full items-center justify-between gap-3 rounded-[var(--radius-card)] border border-brume bg-white px-4 py-2 text-left font-semibold text-nuit"
    >
      {label}
      <span className={cn("relative h-7 w-12 rounded-full transition-colors", checked ? "bg-encre" : "bg-brume")}>
        <span className={cn("absolute top-1 size-5 rounded-full bg-white shadow transition-transform", checked ? "translate-x-6" : "translate-x-1")} />
      </span>
    </button>
  );
}

export default function StartPage() {
  const router = useRouter();
  const setProfile = useAppStore((s) => s.setProfile);
  const today = useToday();
  const [draft, setDraft] = useState<Draft>({ language: "en", largeText: false, readAloud: false });
  const [step, setStep] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [revealed, setRevealed] = useState<Profile | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const t = (k: I18nKey, v?: Record<string, string | number>) => translate(draft.language, k, v);

  // Autosave on this device.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { draft: Draft; step: number };
        // Restoring a device-only draft after mount keeps server and client HTML identical.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDraft(saved.draft);
        setStep(Math.min(saved.step, 5));
      }
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify({ draft, step }));
  }, [draft, step, loaded]);
  useEffect(() => {
    if (loaded) headingRef.current?.focus();
  }, [step, loaded]);
  useEffect(() => {
    document.documentElement.lang = draft.language;
    document.documentElement.classList.toggle("large-text", draft.largeText);
  }, [draft.language, draft.largeText]);

  const set = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
  const isRefugee = draft.choice === "protection";
  const eu = draft.nationality ? isEuEeaCh(draft.nationality) : false;

  const countries = useMemo(() => {
    const list = COUNTRY_CODES.map((c) => ({ code: c, name: countryName(c, draft.language) })).sort((a, b) => a.name.localeCompare(b.name));
    const q = query.trim().toLowerCase();
    return q ? list.filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q) : list;
  }, [query, draft.language]);

  const needsPermit = draft.where !== undefined && draft.where !== "before" && !isRefugee;
  const permitOptions: PermitNow[] = eu ? ["not_applicable", "not_sure"] : ["vlsts_student", "residence_permit", "short_stay_visa", "none_or_expired", "not_sure"];

  const canNext = [
    true,
    !!draft.choice,
    !!draft.nationality,
    !!draft.where && !!draft.arrivalDate && (!needsPermit || !!draft.permitNow),
    !!draft.region,
    !!draft.uiMode,
  ][step];

  function next() {
    if (step === 1 && (draft.choice === "work" || draft.choice === "family")) {
      localStorage.removeItem(KEY);
      router.push(`/not-covered?j=${JOURNEY[draft.choice]}`);
      return;
    }
    if (step === 3 && draft.permitNow === "none_or_expired") {
      // Safe exit: store nothing.
      localStorage.removeItem(KEY);
      router.push("/help");
      return;
    }
    if (step < 5) setStep(step + 1);
    else finish();
  }

  function finish() {
    const p: Profile = {
      journey: JOURNEY[draft.choice ?? "study"],
      nationality: draft.nationality ?? "GH",
      euEeaCh: eu,
      arrival: draft.where === "before" ? "before" : "arrived",
      arrivalDate: draft.arrivalDate,
      permitNow: isRefugee ? "not_applicable" : draft.where === "before" ? (eu ? "not_applicable" : "vlsts_student") : draft.permitNow ?? "not_sure",
      permitExpiry: draft.permitExpiry || undefined,
      region: draft.region ?? "lille",
      uiMode: draft.uiMode ?? "standard",
      largeText: draft.largeText,
      readAloud: draft.readAloud,
      language: draft.language,
      explainLanguage: draft.language,
    };
    setProfile(p);
    localStorage.removeItem(KEY);
    setRevealed(p);
  }

  if (revealed) return <Reveal profile={revealed} today={today} t={t} onGo={() => router.push(revealed.uiMode === "guided" ? "/app/path" : "/app")} />;

  const total = 6;
  const questions: I18nKey[] = ["onb.q1", "onb.q2", "onb.q3", "onb.q4", "onb.q5", "onb.q6"];

  return (
    <div className="min-h-dvh bg-papier">
      <a href="#q" className="skip-link">
        {t("skip")}
      </a>
      <header className="mx-auto flex max-w-2xl items-center justify-between px-5 pt-5">
        <Link href="/" aria-label="Home">
          <Logo />
        </Link>
        <ol className="flex items-center gap-1.5" aria-label={t("onb.step", { n: step + 1, total })}>
          {Array.from({ length: total }).map((_, i) => (
            <li
              key={i}
              className={cn("h-2 rounded-full transition-all duration-300", i === step ? "w-7 bg-encre" : i < step ? "w-2 bg-encre" : "w-2 bg-brume")}
              aria-current={i === step ? "step" : undefined}
            />
          ))}
        </ol>
      </header>

      <main id="q" className="mx-auto max-w-2xl px-5 pb-36 pt-8">
        {step === 0 && (
          <p className="mb-6 flex items-start gap-2 rounded-[var(--radius-card)] border border-brume bg-white p-3 text-[15px] text-graphite">
            <Lock size={18} className="mt-0.5 shrink-0 text-encre" aria-hidden />
            {t("onb.device")}
          </p>
        )}
        <p className="text-sm font-semibold text-encre">{t("onb.step", { n: step + 1, total })}</p>
        <h1 ref={headingRef} tabIndex={-1} className="mt-1 font-display text-3xl font-extrabold outline-none sm:text-4xl">
          {t(questions[step])}
        </h1>

        <div key={step} className="anim-rise mt-7 space-y-3" role="radiogroup" aria-label={t(questions[step])}>
          {step === 0 && (
            <>
              <OptionCard selected={draft.language === "en"} onSelect={() => set({ language: "en" })} title="English" icon={<CountryBadge code="EN" />} />
              <OptionCard selected={draft.language === "fr"} onSelect={() => set({ language: "fr" })} title="Français" icon={<CountryBadge code="FR" />} />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Español", "es"],
                  ["العربية", "ar"],
                  ["中文", "zh"],
                  ["Português", "pt"],
                ].map(([n, c]) => (
                  <div key={c} lang={c} className="rounded-[var(--radius-card)] border border-dashed border-brume bg-white/60 px-3 py-3 text-center text-graphite">
                    <div className="font-semibold">{n}</div>
                    <div className="text-xs text-none">{t("onb.soon")}</div>
                  </div>
                ))}
              </div>
            </>
          )}

          {step === 1 &&
            (["study", "work_after", "short", "protection", "work", "family"] as Choice[]).map((c) => (
              <OptionCard
                key={c}
                selected={draft.choice === c}
                onSelect={() => set({ choice: c })}
                title={t(`onb.q2.${c}` as I18nKey)}
                desc={t(`onb.q2.${c}.d` as I18nKey)}
                icon={<Pictogram name={CHOICE_ICON[c]} size={40} />}
              />
            ))}

          {step === 2 && (
            <>
              <label className="relative block">
                <span className="sr-only">{t("onb.q3.search")}</span>
                <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-none" aria-hidden />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("onb.q3.search")}
                  className="h-14 w-full rounded-[var(--radius-card)] border-2 border-brume bg-white pl-12 pr-4 text-lg text-nuit outline-none placeholder:text-none focus:border-encre"
                  autoFocus
                />
              </label>
              {draft.nationality && (
                <div className="anim-rise flex items-center gap-3 rounded-[var(--radius-card)] bg-nuit p-4 text-white">
                  <CountryBadge code={draft.nationality} dark className="h-10 min-w-12 text-base" />
                  <div>
                    <div className="font-display text-lg font-bold text-white">{countryName(draft.nationality, draft.language)}</div>
                    <div className="text-sm text-encre-clair">
                      {countryPacks[draft.nationality] ? t("onb.q3.pack", { country: countryName(draft.nationality, draft.language) }) : t("onb.q3.nopack")}
                    </div>
                  </div>
                </div>
              )}
              <ul className="max-h-[46vh] overflow-y-auto rounded-[var(--radius-card)] border border-brume bg-white" role="listbox" aria-label={t("onb.q3")}>
                {countries.map((c) => (
                  <li key={c.code}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={draft.nationality === c.code}
                      onClick={() => set({ nationality: c.code })}
                      className={cn(
                        "flex min-h-12 w-full items-center gap-3 border-b border-brume/70 px-4 text-left last:border-b-0 hover:bg-papier",
                        draft.nationality === c.code && "bg-brume/60 font-bold text-nuit",
                      )}
                    >
                      <CountryBadge code={c.code} />
                      <span className="flex-1">{c.name}</span>
                      {countryPacks[c.code] && <span className="rounded-full bg-ok-bg px-2 py-0.5 text-xs font-bold text-ok">Words</span>}
                      {draft.nationality === c.code && <Check size={18} className="text-encre" aria-hidden />}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {step === 3 && (
            <>
              {(["before", "recent", "longer"] as Where[]).map((w) => (
                <OptionCard
                  key={w}
                  selected={draft.where === w}
                  onSelect={() =>
                    set({
                      where: w,
                      arrivalDate: w === "before" ? addMonths(today, 1) : w === "recent" ? addMonths(today, -1) : addMonths(today, -6),
                      permitNow: undefined,
                    })
                  }
                  title={t(`onb.q4.${w}` as I18nKey)}
                  icon={<Pictogram name={w === "before" ? "plane" : w === "recent" ? "calendar" : "house"} size={36} />}
                />
              ))}
              {draft.where && (
                <div className="anim-rise space-y-5 rounded-[var(--radius-card)] border border-brume bg-white p-4">
                  <label className="block">
                    <span className="font-semibold text-nuit">{t(draft.where === "before" ? "onb.q4.date.before" : "onb.q4.date.after")}</span>
                    <input
                      type="date"
                      value={draft.arrivalDate ?? ""}
                      onChange={(e) => set({ arrivalDate: e.target.value })}
                      className="mt-2 h-12 w-full rounded-[var(--radius-btn)] border-2 border-brume px-3 text-nuit outline-none focus:border-encre"
                    />
                  </label>
                  {needsPermit && (
                    <fieldset>
                      <legend className="font-semibold text-nuit">{t("onb.q4.permit")}</legend>
                      <div className="mt-2 grid gap-2">
                        {permitOptions.map((p) => (
                          <label
                            key={p}
                            className={cn(
                              "flex min-h-12 cursor-pointer items-center gap-3 rounded-[var(--radius-btn)] border-2 px-3",
                              draft.permitNow === p ? "border-encre bg-papier" : "border-brume",
                            )}
                          >
                            <input type="radio" name="permit" className="size-4 accent-[var(--encre)]" checked={draft.permitNow === p} onChange={() => set({ permitNow: p })} />
                            <span className="text-nuit">{t(`onb.permit.${p}` as I18nKey)}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}
                  {needsPermit && (draft.permitNow === "vlsts_student" || draft.permitNow === "residence_permit") && (
                    <label className="block">
                      <span className="font-semibold text-nuit">{t("onb.q4.expiry")}</span>
                      <input
                        type="date"
                        value={draft.permitExpiry ?? ""}
                        onChange={(e) => set({ permitExpiry: e.target.value })}
                        className="mt-2 h-12 w-full rounded-[var(--radius-btn)] border-2 border-brume px-3 text-nuit outline-none focus:border-encre"
                      />
                    </label>
                  )}
                </div>
              )}
            </>
          )}

          {step === 4 && (
            <>
              <OptionCard selected={draft.region === "lille"} onSelect={() => set({ region: "lille" })} title={t("onb.q5.lille")} desc={t("onb.q5.lille.d")} icon={<Pictogram name="bus" size={40} />} />
              <OptionCard selected={draft.region === "other"} onSelect={() => set({ region: "other" })} title={t("onb.q5.other")} desc={t("onb.q5.other.d")} icon={<Pictogram name="building" size={40} />} />
            </>
          )}

          {step === 5 && (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {(["guided", "standard", "expert"] as UiMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={draft.uiMode === m}
                    onClick={() => set({ uiMode: m, largeText: m === "guided" ? true : draft.largeText })}
                    className={cn(
                      "flex flex-col gap-3 rounded-[var(--radius-card)] border-2 bg-white p-3 text-left transition hover:-translate-y-0.5",
                      draft.uiMode === m ? "border-encre shadow-[0_10px_30px_-14px_rgba(43,47,204,.55)]" : "border-brume hover:border-encre-clair",
                    )}
                  >
                    <ModePreview mode={m} />
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold leading-tight text-nuit">{t(`onb.q6.${m}` as I18nKey)}</span>
                      <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2", draft.uiMode === m ? "border-encre bg-encre text-white" : "border-brume")}>
                        {draft.uiMode === m && <Check size={12} strokeWidth={4} />}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
              <div className="grid gap-2 pt-2 sm:grid-cols-2">
                <Switch checked={draft.largeText} onChange={(v) => set({ largeText: v })} label={t("onb.q6.large")} />
                <Switch checked={draft.readAloud} onChange={(v) => set({ readAloud: v })} label={t("onb.q6.read")} />
              </div>
            </>
          )}
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-brume bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-5 py-4">
          <button
            type="button"
            onClick={() => (step === 0 ? router.push("/") : setStep(step - 1))}
            className={buttonVariants({ variant: "ghost", size: "lg" })}
          >
            <ArrowLeft size={18} aria-hidden />
            {t("onb.back")}
          </button>
          <button type="button" disabled={!canNext} onClick={next} className={buttonVariants({ size: "lg" })}>
            {step === 5 ? t("onb.finish") : t("onb.next")}
            <ArrowRight size={18} aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}

function Reveal({ profile, today, t, onGo }: { profile: Profile; today: string; t: (k: I18nKey, v?: Record<string, string | number>) => string; onGo: () => void }) {
  const steps = plan(profile, journeys, facts, today);
  const next = upcomingDeadlines(steps, 20).find((s) => s.dueDate! >= today) ?? upcomingDeadlines(steps, 1)[0];
  const pairs = sourcedPairs(countryPacks[profile.nationality]);
  const pair = pairs.find((p) => p.termId === "ameli") ?? pairs[0];
  const pairTerm = pair ? glossary.find((g) => g.id === pair.termId) : undefined;
  const country = countryName(profile.nationality, profile.language);
  const shortLocal = pair ? pair.local.split(" (")[0] : "";
  return (
    <main className="guilloche relative grid min-h-dvh place-items-center overflow-hidden bg-nuit px-5 py-16 text-white">
      <div className="relative flex max-w-xl flex-col items-center text-center">
        {pairTerm ? (
          <StampReveal french={pairTerm.fr} plain={shortLocal} caption={translate(profile.language, "words.closest", { country })} />
        ) : (
          <StampReveal french="Préfecture" plain="the State's office in your area" />
        )}
        <h1 className="anim-rise delay-4 mt-12 font-display text-3xl font-extrabold text-white sm:text-4xl">{t("reveal.ready", { n: steps.length })}</h1>
        <p className="anim-rise delay-4 mt-2 text-lg text-encre-clair">
          {next?.dueDate ? t("reveal.next", { date: formatDate(next.dueDate, profile.language === "fr" ? "fr-FR" : "en-GB") }) : t("reveal.nodeadline")}
        </p>
        <button type="button" onClick={onGo} className={cn(buttonVariants({ variant: "dark", size: "lg" }), "anim-rise delay-5 mt-8")} autoFocus>
          {t("reveal.go")}
          <ArrowRight size={18} aria-hidden />
        </button>
      </div>
    </main>
  );
}
