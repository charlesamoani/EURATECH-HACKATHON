"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { CalendarCheck, Route, BookOpenText, UserRound, ScanSearch, Mail, MessageCircleQuestion, MapPinned, Handshake } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useHydrated, useMode, useT } from "@/store/hooks";
import { Logo } from "./Logo";
import { Disclaimer } from "./Disclaimer";
import { cn } from "@/lib/cn";
import type { UiMode } from "@/lib/contracts";
import { journeys } from "@/lib/content";

const NAV = [
  { href: "/app", key: "nav.today", Icon: CalendarCheck },
  { href: "/app/path", key: "nav.path", Icon: Route },
  { href: "/app/words", key: "nav.words", Icon: BookOpenText },
  { href: "/app/ask", key: "nav.ask", Icon: MessageCircleQuestion },
  { href: "/app/me", key: "nav.me", Icon: UserRound },
] as const;
const EXTRA = [
  { href: "/app/check/student_permit_renewal_lille", key: "nav.check", Icon: ScanSearch, match: "/app/check" },
  { href: "/app/letter", key: "nav.letter", Icon: Mail, match: "/app/letter" },
  { href: "/app/map", key: "nav.map", Icon: MapPinned, match: "/app/map" },
  { href: "/app/services", key: "nav.services", Icon: Handshake, match: "/app/services" },
] as const;

function ModeSwitcher() {
  const mode = useMode();
  const setMode = useAppStore((s) => s.setMode);
  const t = useT();
  return (
    <div role="radiogroup" aria-label={t("switch.mode")} className="flex rounded-full border border-brume bg-white p-0.5 text-[13px] font-semibold">
      {(["guided", "standard", "expert"] as UiMode[]).map((m) => (
        <button
          key={m}
          type="button"
          role="radio"
          aria-checked={mode === m}
          onClick={() => setMode(m)}
          className={cn("min-h-9 rounded-full px-3 transition-colors", mode === m ? "bg-nuit text-white" : "text-graphite hover:text-nuit")}
        >
          {t(`mode.${m}`)}
        </button>
      ))}
    </div>
  );
}

function LangSwitcher() {
  const lang = useAppStore((s) => s.profile?.language ?? "en");
  const setLanguage = useAppStore((s) => s.setLanguage);
  return (
    <button
      type="button"
      onClick={() => setLanguage(lang === "en" ? "fr" : "en")}
      className="min-h-9 rounded-full border border-brume bg-white px-3 text-[13px] font-bold text-nuit hover:border-encre-clair"
      aria-label={lang === "en" ? "Passer en français" : "Switch to English"}
    >
      {lang === "en" ? "FR" : "EN"}
    </button>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const t = useT();
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useHydrated();
  const profile = useAppStore((s) => s.profile);
  const isActive = (href: string) => (href === "/app" ? pathname === "/app" : pathname.startsWith(href));

  useEffect(() => {
    if (hydrated && !profile) router.replace("/start");
  }, [hydrated, profile, router]);

  if (!hydrated || !profile) {
    return (
      <div className="grid min-h-dvh place-items-center bg-papier" aria-busy>
        <div className="size-10 animate-spin rounded-full border-4 border-brume border-t-encre" />
      </div>
    );
  }

  const banner = journeys[profile.journey]?.banner;
  const showExtra = profile.journey !== "refugee-first-steps";

  return (
    <div className="min-h-dvh bg-papier lg:pl-64">
      <a href="#main" className="skip-link">
        {t("skip")}
      </a>
      {/* Side rail (desktop) */}
      <aside className="guilloche fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-nuit px-4 py-6 lg:flex">
        <div className="tricolore-v absolute inset-y-0 right-0 w-1" aria-hidden />
        <Link href="/" className="px-2">
          <Logo dark />
        </Link>
        <nav aria-label="Main" className="mt-10 flex flex-col gap-1">
          {NAV.map(({ href, key, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "group flex min-h-12 items-center gap-3 rounded-xl px-3 font-semibold transition-all",
                isActive(href) ? "bg-white text-nuit shadow-[0_4px_0_rgba(255,255,255,.18)]" : "text-white/75 hover:translate-x-1 hover:bg-white/10 hover:text-white",
              )}
            >
              <Icon size={20} className={cn("transition-transform group-hover:scale-110", isActive(href) && "text-encre")} aria-hidden />
              {t(key)}
            </Link>
          ))}
          {showExtra && (
            <>
              <div className="mx-3 my-3 h-px bg-white/10" />
              {EXTRA.map(({ href, key, Icon, match }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={pathname.startsWith(match) ? "page" : undefined}
                  className={cn(
                    "flex min-h-12 items-center gap-3 rounded-xl px-3 font-semibold transition-colors",
                    pathname.startsWith(match) ? "bg-white text-nuit" : "text-white/75 hover:bg-white/10 hover:text-white",
                  )}
                >
                  <Icon size={20} aria-hidden />
                  {key === "nav.check" ? t("check.title") : key === "nav.letter" ? t("letter.title") : t(key)}
                </Link>
              ))}
            </>
          )}
        </nav>
        <p className="mt-auto px-3 text-xs leading-relaxed text-white/50">{t("landing.principle")}</p>
      </aside>

      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-brume bg-papier/85 backdrop-blur">
        <div className="tricolore h-[3px] lg:hidden" aria-hidden />
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-8">
          <Link href="/app" className="lg:hidden">
            <Logo />
          </Link>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <ModeSwitcher />
            </div>
            <LangSwitcher />
          </div>
        </div>
        <div className="flex justify-center pb-2 sm:hidden">
          <ModeSwitcher />
        </div>
      </header>

      {banner && (
        <div role="note" className="border-b border-warn/20 bg-warn-bg">
          <p className="mx-auto max-w-5xl px-4 py-3 font-semibold text-warn sm:px-8">{t("localonly")}</p>
        </div>
      )}

      <main id="main" className="mx-auto max-w-5xl px-4 pb-32 pt-6 sm:px-8 lg:pb-16">
        {children}
      </main>
      <div className="pb-20 lg:pb-0">
        <Disclaimer />
      </div>

      {/* Bottom nav (mobile) */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-brume bg-white/95 backdrop-blur lg:hidden">
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {NAV.map(({ href, key, Icon }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={isActive(href) ? "page" : undefined}
                className={cn("flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold", isActive(href) ? "text-encre" : "text-none")}
              >
                <span className={cn("grid h-8 w-12 place-items-center rounded-full transition-all", isActive(href) && "-translate-y-0.5 bg-encre text-white shadow-[0_3px_0_var(--encre-deep)]")}>
                  <Icon size={20} aria-hidden />
                </span>
                {key === "nav.ask" ? t("nav.ask.short") : t(key)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
