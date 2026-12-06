"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarCheck, Route, BookOpenText, UserRound, ScanSearch, Mail, Menu, ChevronRight } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useHydrated, useT } from "@/store/hooks";
import { Logo, LogoMark } from "./Logo";
import { Disclaimer } from "./Disclaimer";
import { LangSwitch } from "./LangSwitch";
import { SheetDialog } from "./ui/Sheet";
import { cn } from "@/lib/cn";
import { journeys } from "@/lib/content";
import type { I18nKey } from "@/i18n";

type NavItem = { href: string; key: I18nKey; Icon: typeof Menu; match: string };

const NAV: NavItem[] = [
  { href: "/app", key: "nav.today", Icon: CalendarCheck, match: "/app" },
  { href: "/app/path", key: "nav.path", Icon: Route, match: "/app/path" },
  { href: "/app/words", key: "nav.words", Icon: BookOpenText, match: "/app/words" },
  { href: "/app/me", key: "nav.me", Icon: UserRound, match: "/app/me" },
];
const TOOLS: NavItem[] = [
  { href: "/app/check/student_permit_renewal_lille", key: "nav.check.long", Icon: ScanSearch, match: "/app/check" },
  { href: "/app/letter", key: "nav.letter.long", Icon: Mail, match: "/app/letter" },
];

function MenuLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate: () => void }) {
  const t = useT();
  const { href, key, Icon } = item;
  return (
    <li>
      <Link
        href={href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex min-h-14 items-center gap-3 border-b border-grid-line px-1 text-[18px] font-semibold",
          active ? "text-encre" : "text-ink hover:text-encre",
        )}
      >
        <Icon size={22} aria-hidden className={active ? "text-encre" : "text-ink-mute"} />
        <span className="flex-1">{t(key)}</span>
        {active ? <span className="h-6 w-1 rounded-sm bg-encre" aria-hidden /> : <ChevronRight size={18} aria-hidden className="text-ink-mute" />}
      </Link>
    </li>
  );
}

/**
 * The app frame: a header with the logo, the language switch and a menu, nothing else.
 * Everything you can open lives in the menu sheet.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const t = useT();
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useHydrated();
  const profile = useAppStore((s) => s.profile);
  const [open, setOpen] = useState(false);
  const isActive = (match: string) => (match === "/app" ? pathname === "/app" : pathname.startsWith(match));

  useEffect(() => {
    if (hydrated && !profile) router.replace("/start");
  }, [hydrated, profile, router]);

  if (!hydrated || !profile) {
    return (
      <div className="grid min-h-dvh place-items-center bg-paper" aria-busy>
        <LogoMark size={48} />
      </div>
    );
  }

  const banner = journeys[profile.journey]?.banner;
  const showTools = profile.journey !== "refugee-first-steps";
  const close = () => setOpen(false);

  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <a href="#main" className="skip-link">
        {t("skip")}
      </a>
      <header className="sticky top-0 z-20 border-b border-rule bg-sheet">
        <div className="mx-auto flex h-16 max-w-[var(--page-max)] items-center justify-between gap-3 px-[var(--gutter)]">
          <Link href="/app" aria-label={t("nav.home")} className="rounded-sm">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <LangSwitch />
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={open}
              className="inline-flex min-h-11 items-center gap-2 rounded-sm border-2 border-ink px-3 text-[16px] font-bold text-ink hover:bg-sheet-back"
            >
              <Menu size={20} aria-hidden />
              {t("nav.menu")}
            </button>
          </div>
        </div>
      </header>

      <SheetDialog open={open} onClose={close} title={t("nav.menu")}>
        <nav aria-label={t("nav.main")}>
          <ul>
            {NAV.map((item) => (
              <MenuLink key={item.href} item={item} active={isActive(item.match)} onNavigate={close} />
            ))}
          </ul>
          {showTools && (
            <>
              <h3 className="mt-6 font-sans text-[15px] font-bold text-ink-mute">{t("nav.tools")}</h3>
              <ul className="mt-1">
                {TOOLS.map((item) => (
                  <MenuLink key={item.href} item={item} active={isActive(item.match)} onNavigate={close} />
                ))}
              </ul>
            </>
          )}
        </nav>
      </SheetDialog>

      {banner && (
        <div role="note" className="border-b border-warn bg-warn-bg">
          <p className="mx-auto max-w-[var(--page-max)] px-[var(--gutter)] py-3 font-semibold text-warn">{t("localonly")}</p>
        </div>
      )}

      <main id="main" className="mx-auto w-full max-w-[var(--page-max)] flex-1 px-[var(--gutter)] pb-16 pt-8">
        {children}
      </main>
      <Disclaimer compact />
    </div>
  );
}
