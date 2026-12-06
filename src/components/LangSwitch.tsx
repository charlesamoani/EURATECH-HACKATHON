"use client";
import { useAppStore } from "@/store/useAppStore";
import { useLang, useT } from "@/store/hooks";

/** EN / FR switch. Shows the language you can switch to, written in that language. */
export function LangSwitch() {
  const t = useT();
  const lang = useLang();
  const setLanguage = useAppStore((s) => s.setLanguage);
  const other = lang === "en" ? "fr" : "en";
  return (
    <button
      type="button"
      onClick={() => setLanguage(other)}
      lang={other}
      aria-label={t("landing.lang.label")}
      className="min-h-11 min-w-11 rounded-sm px-2 text-[16px] font-bold text-encre underline-offset-4 hover:underline"
    >
      {other.toUpperCase()}
    </button>
  );
}
