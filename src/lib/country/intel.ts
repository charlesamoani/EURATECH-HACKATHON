/**
 * Country intelligence: everything Cachet knows about one country, read from the
 * registry (content/equivalents/*.json, content/countries/documents.json). Nothing here
 * is generated: a comparison exists only when a pack line names a local thing, and
 * every result says how sure it is (sourced, draft, none, no pack).
 */
import type { CountryPack, Equivalent, EquivalentStatus, GlossaryTerm } from "../contracts";
import { countryPacks, glossary } from "../content";
import { civilDocsConfidence, civilDocsInFrench } from "../countryDocs";
import { countryName } from "../countries";
import { lookup, isUsableEquivalent, type LookupResult } from "../words/lookup";

export type CountryIntel = {
  code: string;
  name: string;
  hasPack: boolean;
  counts: Record<EquivalentStatus, number>;
  /** French admin levels and what they correspond to at home. */
  levels: CountryPack["levels"];
  /** Things a reviewer from that country still has to confirm. */
  openPoints: string[];
  /** true: birth certificates usually come in French; false: no; undefined: depends or unknown. */
  civilDocsInFrench: boolean | undefined;
  civilDocsConfidence: ReturnType<typeof civilDocsConfidence>;
};

export function countryIntel(code: string, locale: "en" | "fr" = "en"): CountryIntel {
  const c = (code ?? "").toUpperCase();
  const pack = countryPacks[c];
  const counts: Record<EquivalentStatus, number> = { sourced: 0, draft: 0, none: 0 };
  for (const e of pack?.entries ?? []) counts[e.status]++;
  return {
    code: c,
    name: c ? countryName(c, locale) : "",
    hasPack: !!pack,
    counts,
    levels: pack?.levels ?? [],
    openPoints: pack?.openPoints ?? [],
    civilDocsInFrench: civilDocsInFrench(c),
    civilDocsConfidence: civilDocsConfidence(c),
  };
}

/** Compare a French admin word with the person's country. Same ladder as the Words page. */
export function compare(query: string, code: string | undefined): LookupResult {
  return lookup(query, code ?? "", glossary, countryPacks);
}

/** Countries that have a pack, by name, for pickers. */
export function packCountries(locale: "en" | "fr" = "en"): { code: string; name: string; sourced: number }[] {
  return Object.values(countryPacks)
    .map((p) => ({ code: p.country, name: countryName(p.country, locale), sourced: p.entries.filter((e) => e.status === "sourced").length }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
}

/** Terms to feature first when showing a country, most useful in the first weeks. */
const FEATURED = ["ameli", "prefecture", "mairie", "acte-de-naissance", "casier-judiciaire", "impots", "caf"];

/**
 * The one comparison to show for a country on a showcase card: a sourced pair first,
 * then a draft one (shown as draft), in the FEATURED order. undefined when the pack
 * has nothing that names a local thing.
 */
export function featuredPair(code: string): { term: GlossaryTerm; equivalent: Equivalent } | undefined {
  const pack = countryPacks[(code ?? "").toUpperCase()];
  if (!pack) return undefined;
  const usable = pack.entries.filter(isUsableEquivalent);
  const rank = (e: Equivalent) => (e.status === "sourced" ? 0 : 1) * 100 + (FEATURED.indexOf(e.termId) === -1 ? 50 : FEATURED.indexOf(e.termId));
  const best = [...usable].sort((a, b) => rank(a) - rank(b))[0];
  const term = best && glossary.find((g) => g.id === best.termId);
  return best && term ? { term, equivalent: best } : undefined;
}

/** The pack country with the most sourced lines: the showcase default when nobody has picked a country. */
export function bestSourcedCountry(): string | undefined {
  return Object.values(countryPacks)
    .map((p) => ({ c: p.country, n: p.entries.filter((e) => e.status === "sourced").length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.c.localeCompare(b.c))[0]?.c;
}
