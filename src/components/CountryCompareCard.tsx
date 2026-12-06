"use client";
import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { useHydrated, useT } from "@/store/hooks";
import { StampReveal } from "@/components/StampReveal";
import {
  bestSourcedCountry,
  featuredPair,
  packCountries,
} from "@/lib/country/intel";
import { countryName, COUNTRY_CODES } from "@/lib/countries";

/**
 * The landing "Words" card. Every word on it comes from the country packs: pick a country
 * and it shows that pack's best line (a sourced one first, a draft one marked as draft),
 * or says plainly that there is no comparison yet.
 */
export function CountryCompareCard() {
  const t = useT();
  const lang = useAppStore((s) => s.profile?.language ?? "en");
  const mine = useAppStore((s) => s.profile?.nationality);
  const [picked, setPicked] = useState<string | undefined>(undefined);
  // Country names come from the runtime (Intl), which differs between the server and the browser: name them after hydration.
  const hydrated = useHydrated();
  const code =
    picked ?? (mine && featuredPair(mine) ? mine : bestSourcedCountry()) ?? "";
  const pair = code ? featuredPair(code) : undefined;
  const withPacks = packCountries(lang);
  const packSet = new Set(withPacks.map((c) => c.code));
  const others = COUNTRY_CODES.filter((c) => !packSet.has(c))
    .map((c) => ({ code: c, name: countryName(c, lang) }))
    .sort((a, b) => a.name.localeCompare(b.name, lang));
  const cName = code ? (hydrated ? countryName(code, lang) : code) : "";

  return (
    <div className="relative mx-auto max-w-md rotate-1 rounded-3xl border border-white/10 bg-white/[0.04] p-8 backdrop-blur-sm sm:p-10">
      <div className="absolute -top-3 left-8 rounded-full bg-nuit px-3 py-1 text-xs font-bold text-encre-clair ring-1 ring-white/15">
        {t("words.title")}
      </div>
      <label
        htmlFor="cmp-country"
        className="block text-sm font-semibold text-encre-clair"
      >
        {t("landing.compare.label")}
      </label>
      <select
        id="cmp-country"
        value={code}
        onChange={(e) => setPicked(e.target.value)}
        className="mt-2 h-11 w-full rounded-xl border border-white/20 bg-nuit px-3 text-[16px] font-semibold text-white focus:border-encre-clair"
      >
        {hydrated ? (
          <>
            <optgroup
              label={t("landing.compare.count", { n: withPacks.length })}
            >
              {withPacks.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="—">
              {others.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </optgroup>
          </>
        ) : (
          <option value={code}>{code}</option>
        )}
      </select>

      <div className="mt-8" aria-live="polite">
        {pair ? (
          <>
            <StampReveal
              key={code + pair.term.id}
              french={pair.term.fr}
              plain={pair.equivalent.local.split(" (")[0]}
              caption={
                <span className="inline-flex flex-wrap items-center justify-center gap-2">
                  {pair.equivalent.status === "sourced" ? (
                    <span className="rounded-full bg-ok-bg px-2 py-0.5 text-xs font-bold text-ok">
                      {t("landing.compare.sourced")}
                    </span>
                  ) : (
                    <span className="rounded-full bg-warn-bg px-2 py-0.5 text-xs font-bold text-warn">
                      {t("landing.compare.draft", { country: cName })}
                    </span>
                  )}
                  <span>{t("step.closest")}</span>
                </span>
              }
            />
            {(pair.equivalent.same[0] || pair.equivalent.differences[0]) && (
              <div className="mt-8 grid grid-cols-2 gap-3 text-left">
                <div className="rounded-xl bg-white/[0.06] p-3">
                  <div className="text-xs font-semibold text-encre-clair">
                    {t("words.same")}
                  </div>
                  <div className="mt-1 text-sm text-white">
                    {pair.equivalent.same[0] ?? "—"}
                  </div>
                </div>
                <div className="rounded-xl bg-white/[0.06] p-3">
                  <div className="text-xs font-semibold text-encre-clair">
                    {t("words.different")}
                  </div>
                  <div className="mt-1 text-sm text-white">
                    {pair.equivalent.differences[0] ?? "—"}
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="text-[16px] text-white/80">
            {t("landing.compare.none", { country: cName })}
          </p>
        )}
      </div>
    </div>
  );
}
