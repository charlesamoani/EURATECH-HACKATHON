"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Cpu, Scale } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useHydrated, useT } from "@/store/hooks";
import { Logo } from "@/components/Logo";
import { StampReveal } from "@/components/StampReveal";
import { Pictogram } from "@/components/Pictogram";
import { Disclaimer } from "@/components/Disclaimer";
import { buttonVariants } from "@/components/ui/button";
import { StatusChip, StampChip } from "@/components/Chips";
import { countryPacks } from "@/lib/content";
import { sourcedPairs } from "@/lib/words/lookup";
import { cn } from "@/lib/cn";

export default function Landing() {
  const t = useT();
  const router = useRouter();
  const hydrated = useHydrated();
  const hasProfile = useAppStore((s) => !!s.profile);
  const loadSample = useAppStore((s) => s.loadSample);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const lang = useAppStore((s) => s.profile?.language ?? "en");
  // Only Sourced pairs on the landing hero.
  const pair = sourcedPairs(countryPacks.GH).find((e) => e.termId === "ameli");

  return (
    <div className="min-h-dvh bg-papier">
      <a href="#main" className="skip-link">
        {t("skip")}
      </a>
      <div className="guilloche relative overflow-hidden bg-nuit">
        <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-encre/30 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-52 -left-40 size-[480px] rounded-full bg-encre-clair/10 blur-3xl" />
        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Logo dark />
          <div className="flex items-center gap-2">
            {hydrated && hasProfile && (
              <Link href="/app" className={buttonVariants({ variant: "outlineDark", size: "sm" })}>
                {t("today.title")}
              </Link>
            )}
            {hydrated && hasProfile && (
              <button type="button" onClick={() => setLanguage(lang === "en" ? "fr" : "en")} className={buttonVariants({ variant: "outlineDark", size: "sm" })}>
                {lang === "en" ? "FR" : "EN"}
              </button>
            )}
          </div>
        </header>

        <main id="main" className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-10 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:pb-32 lg:pt-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 text-sm font-semibold text-encre-clair">
              <span className="size-1.5 rounded-full bg-encre-clair" aria-hidden /> Lille · Tech for Good
            </p>
            <h1 className="mt-6 font-display text-5xl font-extrabold leading-[1.02] text-white sm:text-6xl lg:text-7xl">{t("landing.headline")}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75 sm:text-xl">{t("landing.sub")}</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href={hasProfile ? "/app" : "/start"} className={buttonVariants({ variant: "dark", size: "lg" })}>
                {t("landing.start")} <ArrowRight size={18} aria-hidden />
              </Link>
              <button
                type="button"
                onClick={() => {
                  loadSample();
                  router.push("/app");
                }}
                className={buttonVariants({ variant: "outlineDark", size: "lg" })}
              >
                {t("landing.sample")}
              </button>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm text-white/60">
              <Lock size={14} aria-hidden /> {t("landing.safety")}
            </p>
          </div>

          <div className="relative">
            <div className="relative mx-auto max-w-md rotate-1 rounded-3xl border border-white/10 bg-white/[0.04] p-8 backdrop-blur-sm sm:p-12">
              <div className="absolute -top-3 left-8 rounded-full bg-nuit px-3 py-1 text-xs font-bold uppercase tracking-widest text-encre-clair ring-1 ring-white/15">Words</div>
              {pair && (
                <StampReveal
                  french="Ameli"
                  plain="NHIS in Ghana"
                  caption={
                    <span className="inline-flex flex-wrap items-center justify-center gap-2">
                      <span className="rounded-full bg-ok-bg px-2 py-0.5 text-xs font-bold text-ok">Sourced</span>
                      <span>Closest equivalent, not identical</span>
                    </span>
                  }
                />
              )}
              <div className="anim-rise delay-5 mt-10 grid grid-cols-2 gap-3 text-left">
                <div className="rounded-xl bg-white/[0.06] p-3">
                  <div className="text-xs font-semibold text-encre-clair">Same</div>
                  <div className="mt-1 text-sm text-white">National public health insurance</div>
                </div>
                <div className="rounded-xl bg-white/[0.06] p-3">
                  <div className="text-xs font-semibold text-encre-clair">Different</div>
                  <div className="mt-1 text-sm text-white">Students join for free online</div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Three rows */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-3 lg:gap-8">
          {[
            {
              icon: "calendar" as const,
              title: t("landing.row1.t"),
              desc: t("landing.row1.d"),
              demo: (
                <div className="space-y-2">
                  {[
                    ["Confirm your visa online", "hard_soon"],
                    ["Open a French bank account", "soon"],
                    ["Join French health insurance", "none"],
                  ].map(([x, u], i) => (
                    <div key={x} className="flex items-center gap-3 rounded-lg bg-white px-3 py-2.5 shadow-[0_1px_0_var(--brume)]">
                      <span className={cn("grid size-6 place-items-center rounded-full text-[11px] font-bold", i === 0 ? "bg-encre text-white" : "bg-brume text-encre")}>{i + 1}</span>
                      <span className="flex-1 text-sm font-semibold text-nuit">{x}</span>
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", u === "hard_soon" ? "bg-bad-bg text-bad" : u === "soon" ? "bg-warn-bg text-warn" : "bg-ok-bg text-ok")}>
                        {u === "hard_soon" ? "Soon" : u === "soon" ? "Soon" : "On track"}
                      </span>
                    </div>
                  ))}
                </div>
              ),
            },
            {
              icon: "people" as const,
              title: t("landing.row2.t"),
              desc: t("landing.row2.d"),
              demo: (
                <div className="space-y-2">
                  {[
                    ["Mairie", "MMDA office"],
                    ["Préfecture", "Regional Coordinating Council"],
                    ["CAF", "No equivalent known"],
                  ].map(([f, l]) => (
                    <div key={f} className="flex items-center gap-3 rounded-lg bg-white px-3 py-2.5 shadow-[0_1px_0_var(--brume)]">
                      <StampChip className="text-xs">{f}</StampChip>
                      <span className="text-none">≈</span>
                      <span className={cn("text-sm font-semibold", l.startsWith("No") ? "text-none" : "text-nuit")}>{l}</span>
                    </div>
                  ))}
                </div>
              ),
            },
            {
              icon: "folder" as const,
              title: t("landing.row3.t"),
              desc: t("landing.row3.d"),
              demo: (
                <div className="flex flex-wrap gap-2">
                  <StatusChip verdict="GREEN" />
                  <StatusChip verdict="AMBER" />
                  <StatusChip verdict="RED" />
                  <StatusChip verdict="GREY" />
                </div>
              ),
            },
          ].map((r) => (
            <article key={r.title} className="flex flex-col">
              <Pictogram name={r.icon} size={52} />
              <h2 className="mt-4 font-display text-2xl font-extrabold">{r.title}</h2>
              <p className="mt-2 text-[17px] leading-relaxed text-graphite">{r.desc}</p>
              <div className="paper-grid mt-6 rounded-2xl border border-brume bg-papier p-4">{r.demo}</div>
            </article>
          ))}
        </div>
      </section>

      {/* Principle */}
      <section className="border-y border-brume bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 sm:px-8 md:grid-cols-3">
          <div className="md:col-span-1">
            <h2 className="font-display text-3xl font-extrabold">
              {t("landing.principle").split(" ").slice(0, -1).join(" ")} <span className="highlight">{t("landing.principle").split(" ").slice(-1)[0]}</span>
            </h2>
          </div>
          <div className="flex gap-4">
            <Cpu className="shrink-0 text-encre" size={28} aria-hidden />
            <p className="text-graphite">An AI model reads your documents and letters. It never decides, never adds a requirement, a fee or a deadline.</p>
          </div>
          <div className="flex gap-4">
            <Scale className="shrink-0 text-encre" size={28} aria-hidden />
            <p className="text-graphite">Fixed, tested rules give the marks, each with its official source and the date we checked it. Letters that look like a decision go to a person.</p>
          </div>
        </div>
      </section>

      <Disclaimer />
    </div>
  );
}
