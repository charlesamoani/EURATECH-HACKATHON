"use client";
import { ExternalLink, Phone, Users } from "lucide-react";
import { useT } from "@/store/hooks";
import { Pictogram } from "./Pictogram";

/** Free help anywhere in France. Opening hours are on each site, not copied here. */
const LINKS = [
  { label: "La Cimade (free help for foreigners)", url: "https://www.lacimade.org/etre-aide-par-la-cimade/", Icon: Users },
  { label: "France Services (free help in person, near you)", url: "https://www.france-services.gouv.fr", Icon: Users },
  { label: "Free legal information (justice.fr)", url: "https://www.justice.fr", Icon: Users },
  { label: "Allo Service Public", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F33328", Icon: Phone },
];

/** stacked: one column of links, for narrow places such as an answer in a conversation. */
export function HandOffBlock({ compact, stacked }: { compact?: boolean; stacked?: boolean }) {
  const t = useT();
  return (
    <section aria-labelledby="handoff-title" className="overflow-hidden rounded-[var(--radius-card)] bg-nuit text-white">
      <div className="flex items-start gap-4 p-5 sm:p-6">
        <div className="hidden shrink-0 rounded-xl bg-white p-2 sm:block">
          <Pictogram name="hand-off" size={44} />
        </div>
        <div className="min-w-0">
          <h2 id="handoff-title" className="font-display text-xl font-bold text-white sm:text-2xl">
            {t("handoff.title")}
          </h2>
          <p className="mt-1 text-encre-clair">{t("handoff.sub")}</p>
        </div>
      </div>
      {!compact && (
        <ul className={stacked ? "grid gap-px bg-white/10" : "grid gap-px bg-white/10 sm:grid-cols-2"}>
          {LINKS.map(({ label, url, Icon }) => (
            <li key={url} className="bg-nuit">
              <a href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center gap-3 px-5 py-3 text-[15px] font-semibold text-white hover:bg-white/5">
                <Icon size={18} className="shrink-0 text-encre-clair" aria-hidden />
                <span className="flex-1">{label}</span>
                <ExternalLink size={15} className="shrink-0 text-encre-clair" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
