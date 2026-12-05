"use client";
import Link from "next/link";
import { useT } from "@/store/hooks";
import { Logo } from "./Logo";
import { useDemo } from "./Demo";

/**
 * The permanent footer. Its first line never changes: Cachet is an independent
 * project, not an official service. "Demo data, fictional people" shows in demo mode.
 */
export function Disclaimer({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const demo = useDemo();
  const link = "text-encre underline-offset-4 hover:underline";
  return (
    <footer className="border-t border-rule bg-sheet text-ink-soft">
      <div className="mx-auto flex max-w-[var(--page-max)] flex-col gap-4 px-[var(--gutter)] py-8">
        <p className="max-w-[68ch] text-[17px] font-semibold text-ink">{t("footer.independent")}</p>
        {demo && <p className="text-[15px] text-ink-mute">{t("footer.demo")}</p>}
        {!compact && <p className="max-w-[68ch] text-[15px] text-ink-mute">{t("footer.disclaimer")}</p>}
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-semibold">
          <a className={link} href="https://www.france-services.gouv.fr" target="_blank" rel="noopener noreferrer">
            {t("footer.help")}
          </a>
          <a className={link} href="https://www.service-public.gouv.fr" target="_blank" rel="noopener noreferrer">
            {t("footer.sp")}
          </a>
          <Link className={link} href="/legal/mentions">
            {t("footer.mentions")}
          </Link>
          <Link className={link} href="/legal/privacy">
            {t("footer.privacy")}
          </Link>
          <Link className={link} href="/legal/about">
            {t("footer.about")}
          </Link>
        </nav>
        {!compact && (
          <div>
            <Logo />
          </div>
        )}
      </div>
    </footer>
  );
}
