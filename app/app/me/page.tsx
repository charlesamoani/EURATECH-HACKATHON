"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Upload, Trash2, Sparkles, RotateCcw, Lock } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useT } from "@/store/hooks";
import { buttonVariants } from "@/components/ui/button";
import { ModePreview } from "@/components/ModePreview";
import { CountryBadge } from "@/components/CountryBadge";
import { cn } from "@/lib/cn";
import { countryName } from "@/lib/countries";
import type { JourneyId, UiMode } from "@/lib/contracts";
import { journeys } from "@/lib/content";
import { formatDate } from "@/lib/journey/dates";
import { MoveDevice } from "@/components/MoveDevice";

export default function MePage() {
  const t = useT();
  const router = useRouter();
  const s = useAppStore();
  const p = s.profile!;
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");

  const doExport = () => {
    const blob = new Blob([s.exportJson()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "cachet-my-plan.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const row = (label: string, value: React.ReactNode) => (
    <div className="flex items-center justify-between gap-4 border-b border-brume py-3 last:border-b-0">
      <dt className="text-graphite">{label}</dt>
      <dd className="text-right font-semibold text-nuit">{value}</dd>
    </div>
  );

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{t("me.title")}</h1>

      <section className="rounded-2xl border border-brume bg-white p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold">{t("me.profile")}</h2>
        <dl className="mt-3">
          {row("Journey", journeys[p.journey].title.standard)}
          {row(
            "Home country",
            <span className="inline-flex items-center gap-2">
              <CountryBadge code={p.nationality} /> {countryName(p.nationality, p.language)}
            </span>,
          )}
          {p.arrivalDate && row(p.arrival === "before" ? "Arriving" : "Arrived", formatDate(p.arrivalDate))}
          {p.permitExpiry && row("Permit ends", formatDate(p.permitExpiry))}
          {row("City", p.city ?? (p.region === "lille" ? "Lille" : "Elsewhere in France"))}
        </dl>
        <div id="journey" className="mt-4 flex flex-wrap gap-2">
          {(Object.keys(journeys) as JourneyId[]).filter((j) => journeys[j].depth !== "stub").map((j) => (
            <button
              key={j}
              type="button"
              onClick={() => s.patchProfile({ journey: j })}
              aria-pressed={p.journey === j}
              className={cn("min-h-11 rounded-full border-2 px-4 font-semibold", p.journey === j ? "border-encre bg-encre text-white" : "border-brume text-nuit hover:border-encre-clair")}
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
              className={cn("flex flex-col gap-2 rounded-[var(--radius-card)] border-2 p-3 text-left", p.uiMode === m ? "border-encre" : "border-brume hover:border-encre-clair")}
            >
              <ModePreview mode={m} />
              <span className="font-display font-bold text-nuit">{t(`onb.q6.${m}`)}</span>
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => s.patchProfile({ largeText: !p.largeText })} aria-pressed={p.largeText} className={cn(buttonVariants({ variant: p.largeText ? "primary" : "secondary" }))}>
            {t("onb.q6.large")}
          </button>
          <button type="button" onClick={() => s.patchProfile({ readAloud: !p.readAloud })} aria-pressed={p.readAloud} className={cn(buttonVariants({ variant: p.readAloud ? "primary" : "secondary" }))}>
            {t("onb.q6.read")}
          </button>
          <button type="button" onClick={() => s.setLanguage(p.language === "en" ? "fr" : "en")} className={buttonVariants({ variant: "secondary" })}>
            {t("me.lang")}: {p.language === "en" ? "English" : "Français"}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-brume bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold">
          <Lock size={18} className="text-encre" aria-hidden /> {t("landing.safety")}
        </h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={doExport} className={buttonVariants({ variant: "secondary" })}>
            <Download size={16} aria-hidden /> {t("me.export")}
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className={buttonVariants({ variant: "secondary" })}>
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
              setMsg(s.importJson(await f.text()) ? t("me.imported") : t("me.badfile"));
              e.target.value = "";
            }}
          />
          <button type="button" onClick={() => { s.loadSample(); setMsg("Ama Example"); }} className={buttonVariants({ variant: "secondary" })}>
            <Sparkles size={16} aria-hidden /> {t("me.sample")}
          </button>
          <Link href="/start" className={buttonVariants({ variant: "secondary" })}>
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
        {msg && <p className="mt-3 font-semibold text-ok" role="status">{msg}</p>}
      </section>

      <MoveDevice />

      <section className="rounded-2xl border border-brume bg-white p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold">{t("me.legal")}</h2>
        <ul className="mt-3 flex flex-wrap gap-4 font-semibold">
          <li><Link className="text-encre hover:underline" href="/legal/mentions">{t("footer.mentions")}</Link></li>
          <li><Link className="text-encre hover:underline" href="/legal/privacy">{t("footer.privacy")}</Link></li>
          <li><Link className="text-encre hover:underline" href="/legal/about">{t("footer.about")}</Link></li>
        </ul>
      </section>
    </div>
  );
}
