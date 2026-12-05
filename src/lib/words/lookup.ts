/**
 * Words lookup ladder:
 * 1. Curated equivalent for the user's country (with its status chip).
 * 2. Glossary only: plain line and "No equivalent known for your country."
 * 3. Unknown term: AI explanation path, labelled "AI explanation, not checked", never stored.
 */
import type { CountryPack, Equivalent, GlossaryTerm } from "../contracts";
import { stripAccents } from "../engine/fuzzy";

export type LookupResult =
  | { kind: "equivalent"; term: GlossaryTerm; equivalent: Equivalent }
  | { kind: "glossary"; term: GlossaryTerm }
  | { kind: "unknown"; query: string };

export function normaliseTerm(s: string): string {
  return stripAccents(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function findTerm(query: string, glossary: GlossaryTerm[]): GlossaryTerm | undefined {
  const q = normaliseTerm(query);
  if (!q) return undefined;
  return (
    glossary.find((t) => normaliseTerm(t.fr) === q || normaliseTerm(t.id) === q || t.aliases.some((a) => normaliseTerm(a) === q)) ??
    glossary.find((t) => normaliseTerm(t.fr).startsWith(q) || t.aliases.some((a) => normaliseTerm(a).startsWith(q)))
  );
}

export function suggest(query: string, glossary: GlossaryTerm[], max = 6): GlossaryTerm[] {
  const q = normaliseTerm(query);
  if (!q) return [];
  return glossary
    .filter((t) => [t.fr, t.id, ...t.aliases].some((x) => normaliseTerm(x).includes(q)))
    .slice(0, max);
}

export function lookup(query: string, country: string, glossary: GlossaryTerm[], packs: Record<string, CountryPack>): LookupResult {
  const term = findTerm(query, glossary);
  if (!term) return { kind: "unknown", query: query.trim() };
  const eq = packs[country.toUpperCase()]?.entries.find((e) => e.termId === term.id);
  if (eq) return { kind: "equivalent", term, equivalent: eq };
  return { kind: "glossary", term };
}

/** Pairs allowed on the landing hero: Sourced only, never None. */
export function sourcedPairs(pack: CountryPack | undefined): Equivalent[] {
  return pack ? pack.entries.filter((e) => e.status === "sourced") : [];
}
