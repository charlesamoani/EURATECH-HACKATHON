"use client";
import { useState } from "react";
import Link from "next/link";
import { ExternalLink, HandCoins, ShieldCheck } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useT } from "@/store/hooks";
import { categoryOf } from "@/lib/engine/categories";
import { listings } from "@/lib/services/data";
import { countsVisits, fitsCategory, orderListings, relationOf, type Listing } from "@/lib/services/listings";
import { formatChecked } from "@/lib/facts";
import { ConsentSheet } from "@/components/ConsentSheet";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";

const open = (url: string) => window.open(url, "_blank", "noopener,noreferrer");

export default function ServicesPage() {
  const t = useT();
  const profile = useAppStore((s) => s.profile)!;
  const lang = profile.language;
  const who = categoryOf(profile.journey);
  const [mineOnly, setMineOnly] = useState(true);
  const [asking, setAsking] = useState<Listing | null>(null);

  const all = orderListings(listings, who);
  const shown = mineOnly ? all.filter((l) => fitsCategory(l, who)) : all;
  const groups = [
    { key: "services.group.public" as const, items: shown.filter((l) => l.kind === "public") },
    { key: "services.group.nonprofit" as const, items: shown.filter((l) => l.kind === "nonprofit") },
    { key: "services.group.partners" as const, items: shown.filter((l) => l.kind === "company") },
  ];

  const visit = (l: Listing) => (countsVisits(l) ? setAsking(l) : open(l.url));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{t("services.title")}</h1>
        <p className="mt-1 max-w-2xl text-lg text-graphite">{t("services.sub")}</p>
      </header>

      <section aria-labelledby="services-rules" className="rounded-2xl border border-brume bg-white p-5">
        <h2 id="services-rules" className="flex items-center gap-2 font-display text-lg font-bold">
          <ShieldCheck size={18} className="text-encre" aria-hidden /> {t("services.rules.title")}
        </h2>
        <ul className="mt-2 space-y-1.5 text-graphite">
          {(["services.rules.docs", "services.rules.order", "services.rules.money", "services.rules.prospects"] as const).map((k) => (
            <li key={k} className="flex gap-2">
              <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-encre" aria-hidden />
              {t(k)}
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-2" role="group" aria-label={t("services.filter")}>
        {[true, false].map((v) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={mineOnly === v}
            onClick={() => setMineOnly(v)}
            className={cn("min-h-11 rounded-full border-2 px-4 font-semibold", mineOnly === v ? "border-encre bg-encre text-white" : "border-brume bg-white text-nuit hover:border-encre-clair")}
          >
            {v ? t("services.filter.mine") : t("services.filter.all")}
          </button>
        ))}
      </div>

      {groups.map((g) => (
        <section key={g.key} aria-labelledby={g.key} className="space-y-3">
          <h2 id={g.key} className="font-display text-xl font-bold">
            {t(g.key)}
          </h2>
          {g.items.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-brume bg-white/60 p-4 text-graphite">
              {g.key === "services.group.partners" ? t("services.partners.empty") : t("services.group.empty")}
            </p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {g.items.map((l) => (
                <li key={l.id} className="flex flex-col rounded-2xl border border-brume bg-white p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-papier px-2.5 py-0.5 text-xs font-semibold text-graphite">{t(`services.kind.${l.kind}`)}</span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        relationOf(l) === "not_partner" ? "bg-papier text-graphite" : "bg-encre text-white",
                      )}
                    >
                      {t(`services.rel.${relationOf(l)}`)}
                    </span>
                    {l.costToUser && <span className="rounded-full bg-ok-bg px-2.5 py-0.5 text-xs font-semibold text-ok">{t(`services.cost.${l.costToUser}`)}</span>}
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-nuit">{l.name}</h3>
                  <p className="mt-1 flex-1 text-graphite">{l.description[lang]}</p>
                  <p className="mt-3 flex items-start gap-2 text-sm text-graphite">
                    <HandCoins size={16} className="mt-0.5 shrink-0 text-encre" aria-hidden />
                    <span>
                      {t(`services.disclose.${l.commercial.type}`)}
                      {l.commercial.note ? ` ${l.commercial.note}` : ""}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-none">{t("services.checked", { date: formatChecked(l.checkedOn) })}</p>
                  <button type="button" onClick={() => visit(l)} className={cn(buttonVariants({ variant: "secondary" }), "mt-3 self-start")}>
                    {t("services.open")} <ExternalLink size={16} aria-hidden />
                    <span className="sr-only">{t("services.newtab")}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <p className="text-graphite">
        {t("services.org")}{" "}
        <Link href="/organisations" className="font-semibold text-encre hover:underline">
          {t("services.org.link")}
        </Link>
      </p>

      {asking && (
        <ConsentSheet
          title="services.consent.title"
          items={["services.consent.what", "services.consent.not", "services.consent.money"]}
          yes="services.consent.yes"
          no="services.consent.no"
          onAccept={() => {
            const l = asking;
            setAsking(null);
            open(l.url);
            void fetch("/api/referral", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ listingId: l.id, consent: true }), keepalive: true }).catch(() => undefined);
          }}
          onSamples={() => {
            const l = asking;
            setAsking(null);
            open(l.url);
          }}
          onClose={() => setAsking(null)}
        />
      )}
    </div>
  );
}
