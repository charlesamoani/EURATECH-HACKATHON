"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Download,
  Upload,
  Trash2,
  Sparkles,
  RotateCcw,
  Lock,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useT } from "@/store/hooks";
import { buttonVariants } from "@/components/ui/button";
import { ModePreview } from "@/components/ModePreview";
import { CountryBadge } from "@/components/CountryBadge";
import { cn } from "@/lib/cn";
import { COUNTRY_CODES, countryName, isEuEeaCh } from "@/lib/countries";
import type { JourneyId, UiMode } from "@/lib/contracts";
import { journeys } from "@/lib/content";
import { MoveDevice } from "@/components/MoveDevice";

export default function MePage() {
  const t = useT();
  const router = useRouter();
  const s = useAppStore();
  const p = s.profile!;
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const countries = useMemo(
    () =>
      COUNTRY_CODES.map((c) => ({
        code: c,
        name: countryName(c, p.language),
      })).sort((a, b) => a.name.localeCompare(b.name, p.language)),
    [p.language],
  );

  const doExport = () => {
    const blob = new Blob([s.exportJson()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "cachet-my-plan.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
        {t("me.title")}
      </h1>

      <section className="rounded-2xl border border-brume bg-white p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold">{t("me.profile")}</h2>
        <p className="mt-1 text-graphite">{t("me.edit.hint")}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="me-country"
              className="text-sm font-semibold text-graphite"
            >
              {t("me.f.country")}
            </label>
            <span className="mt-1 flex items-center gap-2">
              <CountryBadge code={p.nationality} />
              <select
                id="me-country"
                value={p.nationality}
                onChange={(e) =>
                  s.patchProfile({
                    nationality: e.target.value,
                    euEeaCh: isEuEeaCh(e.target.value),
                  })
                }
                className="h-11 min-w-0 flex-1 rounded-lg border-2 border-brume bg-white px-2 text-nuit focus:border-encre"
              >
                <option value="ZZ">{t("me.f.notgiven")}</option>
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </span>
          </div>
          <div>
            <label
              htmlFor="me-city"
              className="text-sm font-semibold text-graphite"
            >
              {t("me.f.city")}
            </label>
            <input
              id="me-city"
              defaultValue={p.city ?? ""}
              key={p.city ?? ""}
              onBlur={(e) => {
                const v = e.target.value.trim().slice(0, 80) || undefined;
                if (v !== p.city) s.patchProfile({ city: v });
              }}
              autoComplete="address-level2"
              className="mt-1 h-11 w-full rounded-lg border-2 border-brume px-3 text-nuit outline-none focus:border-encre"
            />
          </div>
          <div>
            <label
              htmlFor="me-arrival"
              className="text-sm font-semibold text-graphite"
            >
              {t("me.f.arrival")}
            </label>
            <input
              id="me-arrival"
              type="date"
              value={p.arrivalDate ?? ""}
              onChange={(e) =>
                s.patchProfile({ arrivalDate: e.target.value || undefined })
              }
              className="mt-1 h-11 w-full rounded-lg border-2 border-brume px-3 text-nuit outline-none focus:border-encre"
            />
          </div>
          <div>
            <label
              htmlFor="me-expiry"
              className="text-sm font-semibold text-graphite"
            >
              {t("me.f.expiry")}
            </label>
            <input
              id="me-expiry"
              type="date"
              value={p.permitExpiry ?? ""}
              onChange={(e) =>
                s.patchProfile({ permitExpiry: e.target.value || undefined })
              }
              className="mt-1 h-11 w-full rounded-lg border-2 border-brume px-3 text-nuit outline-none focus:border-encre"
            />
          </div>
          <div>
            <label
              htmlFor="me-region"
              className="text-sm font-semibold text-graphite"
            >
              {t("me.f.region")}
            </label>
            <select
              id="me-region"
              value={p.region}
              onChange={(e) =>
                s.patchProfile({ region: e.target.value as "lille" | "other" })
              }
              className="mt-1 h-11 w-full rounded-lg border-2 border-brume bg-white px-2 text-nuit focus:border-encre"
            >
              <option value="lille">{t("onb.q5.lille")}</option>
              <option value="other">{t("onb.q5.other")}</option>
            </select>
          </div>
        </div>
        <p className="mt-5 text-sm font-semibold text-graphite">
          {t("me.f.journey")}
        </p>
        <div id="journey" className="mt-2 flex flex-wrap gap-2">
          {(Object.keys(journeys) as JourneyId[])
            .filter((j) => journeys[j].depth !== "stub")
            .map((j) => (
              <button
                key={j}
                type="button"
                onClick={() => s.patchProfile({ journey: j })}
                aria-pressed={p.journey === j}
                className={cn(
                  "min-h-11 rounded-full border-2 px-4 font-semibold",
                  p.journey === j
                    ? "border-encre bg-encre text-white"
                    : "border-brume text-nuit hover:border-encre-clair",
                )}
              >
                {journeys[j].title.standard}
              </button>
            ))}
        </div>
      </section>

      <section className="rounded-2xl border border-brume bg-white p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold">{t("me.mode")}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {(["guided", "standard", "expert"] as UiMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => s.setMode(m)}
              aria-pressed={p.uiMode === m}
              className={cn(
                "flex flex-col gap-2 rounded-[var(--radius-card)] border-2 p-3 text-left",
                p.uiMode === m
                  ? "border-encre"
                  : "border-brume hover:border-encre-clair",
              )}
            >
              <ModePreview mode={m} />
              <span className="font-display font-bold text-nuit">
                {t(`onb.q6.${m}`)}
              </span>
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => s.patchProfile({ largeText: !p.largeText })}
            aria-pressed={p.largeText}
            className={cn(
              buttonVariants({
                variant: p.largeText ? "primary" : "secondary",
              }),
            )}
          >
            {t("onb.q6.large")}
          </button>
          <button
            type="button"
            onClick={() => s.patchProfile({ readAloud: !p.readAloud })}
            aria-pressed={p.readAloud}
            className={cn(
              buttonVariants({
                variant: p.readAloud ? "primary" : "secondary",
              }),
            )}
          >
            {t("onb.q6.read")}
          </button>
          <button
            type="button"
            onClick={() => s.setLanguage(p.language === "en" ? "fr" : "en")}
            className={buttonVariants({ variant: "secondary" })}
          >
            {t("me.lang")}: {p.language === "en" ? "English" : "Français"}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-brume bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold">
          <Lock size={18} className="text-encre" aria-hidden />{" "}
          {t("landing.safety")}
        </h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={doExport}
            className={buttonVariants({ variant: "secondary" })}
          >
            <Download size={16} aria-hidden /> {t("me.export")}
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className={buttonVariants({ variant: "secondary" })}
          >
            <Upload size={16} aria-hidden /> {t("me.import")}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setMsg(
                s.importJson(await f.text())
                  ? t("me.imported")
                  : t("me.badfile"),
              );
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => {
              s.loadSample();
              setMsg("Ama Example");
            }}
            className={buttonVariants({ variant: "secondary" })}
          >
            <Sparkles size={16} aria-hidden /> {t("me.sample")}
          </button>
          <Link
            href="/start"
            className={buttonVariants({ variant: "secondary" })}
          >
            <RotateCcw size={16} aria-hidden /> {t("me.restart")}
          </Link>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t("me.erase.confirm"))) {
                s.eraseAll();
                router.push("/");
              }
            }}
            className={cn(buttonVariants({ variant: "secondary" }), "text-bad")}
          >
            <Trash2 size={16} aria-hidden /> {t("me.erase")}
          </button>
        </div>
        {msg && (
          <p className="mt-3 font-semibold text-ok" role="status">
            {msg}
          </p>
        )}
      </section>

      <MoveDevice />

      <section className="rounded-2xl border border-brume bg-white p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold">{t("me.legal")}</h2>
        <ul className="mt-3 flex flex-wrap gap-4 font-semibold">
          <li>
            <Link className="text-encre hover:underline" href="/legal/mentions">
              {t("footer.mentions")}
            </Link>
          </li>
          <li>
            <Link className="text-encre hover:underline" href="/legal/privacy">
              {t("footer.privacy")}
            </Link>
          </li>
          <li>
            <Link className="text-encre hover:underline" href="/legal/about">
              {t("footer.about")}
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}
