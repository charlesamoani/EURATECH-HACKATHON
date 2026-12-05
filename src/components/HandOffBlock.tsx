"use client";
import { ExternalLink, Phone, Users } from "lucide-react";
import { useT } from "@/store/hooks";
import { Pictogram } from "./Pictogram";

/** Seed B5. Links and opening times to be confirmed by a person before the demo. */
const LINKS = [
  { label: "La Cimade (opening hours to confirm)", url: "https://www.lacimade.org/etre-aide-par-la-cimade/", Icon: Users },
  { label: "Your school's international office (Maison Internationale or equivalent)", url: "https://www.univ-lille.fr/international", Icon: Users },
  { label: "Bar association legal-aid desk (Ordre des avocats de Lille)", url: "https://www.avocats-lille.com", Icon: Users },
  { label: "Allo Service Public", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F33328", Icon: Phone },
];

export function HandOffBlock({ compact }: { compact?: boolean }) {
  const t = useT();
  return (
    <section aria-labelledby="handoff-title" className="overflow-hidden rounded-[var(--radius-card)] bg-ink text-white">
      <div className="flex items-start gap-4 p-5 sm:p-6">
        <div className="hidden shrink-0 rounded-xl bg-white p-2 sm:block">
          <Pictogram name="hand-off" size={44} />
        </div>
        <div className="min-w-0">
          <h2 id="handoff-title" className="font-display text-xl font-bold text-white sm:text-2xl">
            {t("handoff.title")}
          </h2>
          <p className="mt-1 text-on-dark-soft">{t("handoff.sub")}</p>
        </div>
      </div>
      {!compact && (
        <ul className="grid gap-px bg-white/10 sm:grid-cols-2">
          {LINKS.map(({ label, url, Icon }) => (
            <li key={url} className="bg-ink">
              <a href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center gap-3 px-5 py-3 text-[15px] font-semibold text-white hover:bg-white/5">
                <Icon size={18} className="shrink-0 text-on-dark-soft" aria-hidden />
                <span className="flex-1">{label}</span>
                <ExternalLink size={15} className="shrink-0 text-on-dark-soft" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
