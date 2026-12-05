"use client";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { useT } from "@/store/hooks";
import { Pictogram } from "./Pictogram";
import { buttonVariants } from "./ui/button";

const LINKS = [
  { label: "service-public.gouv.fr: foreigners in France", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/N110" },
  { label: "France-Visas", url: "https://france-visas.gouv.fr" },
  { label: "ANEF (online requests)", url: "https://administration-etrangers-en-france.interieur.gouv.fr" },
  { label: "Welcome to France (official)", url: "https://www.welcometofrance.com" },
];

export function StubView() {
  const t = useT();
  return (
    <div className="mx-auto max-w-2xl py-6 text-center">
      <div className="mx-auto grid size-28 place-items-center rounded-full bg-white shadow-sm">
        <Pictogram name="question" size={72} />
      </div>
      <h1 className="mt-6 font-display text-4xl font-extrabold">{t("stub.title")}</h1>
      <p className="mt-3 text-lg text-graphite">{t("stub.sub")}</p>
      <ul className="mt-8 space-y-2 text-left">
        {LINKS.map((l) => (
          <li key={l.url}>
            <a href={l.url} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center justify-between gap-3 rounded-[var(--radius-card)] border border-brume bg-white px-5 font-semibold text-nuit hover:border-encre-clair">
              {l.label} <ExternalLink size={16} className="text-encre" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
      <Link href="/start" className={buttonVariants({ variant: "secondary", size: "lg" }) + " mt-8"}>
        {t("me.restart")}
      </Link>
    </div>
  );
}
