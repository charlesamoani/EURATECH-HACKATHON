/**
 * Words lookup ladder. It always returns something a person can use:
 * 1. A curated equivalent for the user's country that names a local thing (status sourced or draft).
 * 2. Otherwise the glossary term in plain words, with why there is no local name:
 *    "none" (the pack says no equivalent is known), "noentry" (the pack has no line for it yet)
 *    or "nopack" (no pack for that country). Never an empty "Closest in ..." line.
 * 3. A word not in the glossary: "not in the glossary yet", the AI option, and the closest glossary terms.
 */
import type { CountryPack, Equivalent, GlossaryTerm } from "../contracts";
import { stripAccents } from "../engine/fuzzy";

export type NoEquivalentReason = "none" | "noentry" | "nopack";

export type LookupResult =
  | { kind: "equivalent"; term: GlossaryTerm; equivalent: Equivalent }
  /** No line for the term itself, but a broader term has one (CPAM through Ameli). */
  | { kind: "related"; term: GlossaryTerm; via: GlossaryTerm; equivalent: Equivalent }
  | { kind: "glossary"; term: GlossaryTerm; reason: NoEquivalentReason; note?: string }
  | { kind: "unknown"; query: string; aiOption: true; closest: GlossaryTerm[] };

/** An equivalent worth showing under "Closest in ...": it names a local thing. */
export function isUsableEquivalent(e: Equivalent | undefined): boolean {
  return !!e && e.status !== "none" && e.local.trim().length > 0;
}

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

/**
 * Glossary terms near a query: whole query first, then terms scored by the query's
 * words (a word that is the whole term counts most, then a word inside the term,
 * then part of a word). Can be empty for gibberish.
 */
export function closestTerms(query: string, glossary: GlossaryTerm[], max = 3): GlossaryTerm[] {
  const found: GlossaryTerm[] = [...suggest(query, glossary, max)];
  const words = normaliseTerm(query).split(" ").filter((x) => x.length >= 3);
  const scored = glossary
    .map((t) => {
      const keys = [t.fr, t.id, ...t.aliases].map(normaliseTerm);
      let score = 0;
      for (const w of words) {
        if (keys.some((k) => k === w)) score += 3;
        else if (keys.some((k) => k.split(" ").includes(w))) score += 2;
        else if (keys.some((k) => k.includes(w))) score += 1;
      }
      return { t, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  for (const { t } of scored) if (!found.includes(t)) found.push(t);
  return found.slice(0, max);
}

export function lookup(query: string, country: string, glossary: GlossaryTerm[], packs: Record<string, CountryPack>): LookupResult {
  const term = findTerm(query, glossary);
  if (!term) return { kind: "unknown", query: query.trim(), aiOption: true, closest: closestTerms(query, glossary) };
  const pack = packs[(country ?? "").toUpperCase()];
  if (!pack) return { kind: "glossary", term, reason: "nopack" };
  const eq = pack.entries.find((e) => e.termId === term.id);
  if (!eq) {
    for (const id of term.related) {
      const via = glossary.find((g) => g.id === id);
      const viaEq = pack.entries.find((e) => e.termId === id);
      if (via && isUsableEquivalent(viaEq)) return { kind: "related", term, via, equivalent: viaEq! };
    }
    return { kind: "glossary", term, reason: "noentry" };
  }
  if (isUsableEquivalent(eq)) return { kind: "equivalent", term, equivalent: eq };
  const note = eq.differences[0];
  return note ? { kind: "glossary", term, reason: "none", note } : { kind: "glossary", term, reason: "none" };
}

/** Pairs allowed on the landing hero: Sourced only, never None. */
export function sourcedPairs(pack: CountryPack | undefined): Equivalent[] {
  return pack ? pack.entries.filter((e) => e.status === "sourced") : [];
}
