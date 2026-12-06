"use client";
import Link from "next/link";
import { useT } from "@/store/hooks";
import { Logo } from "./Logo";

export function Disclaimer({ dark = false }: { dark?: boolean }) {
  const t = useT();
  const link = dark ? "text-encre-clair hover:text-white" : "text-encre hover:underline";
  return (
    <footer className={dark ? "bg-nuit text-white/80" : "border-t border-brume bg-white text-graphite"}>
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-5 py-8 sm:px-8">
        <p className="max-w-3xl text-[15px] leading-relaxed">{t("footer.disclaimer")}</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
          <a className={link} href="https://www.univ-lille.fr/international" target="_blank" rel="noopener noreferrer">{t("footer.school")}</a>
          <a className={link} href="https://www.service-public.gouv.fr" target="_blank" rel="noopener noreferrer">{t("footer.sp")}</a>
          <Link className={link} href="/legal/mentions">{t("footer.mentions")}</Link>
          <Link className={link} href="/legal/privacy">{t("footer.privacy")}</Link>
          <Link className={link} href="/legal/about">{t("footer.about")}</Link>
          <Link className={link} href="/organisations">{t("footer.orgs")}</Link>
        </nav>
        <div className="opacity-80"><Logo dark={dark} /></div>
      </div>
    </footer>
  );
}
