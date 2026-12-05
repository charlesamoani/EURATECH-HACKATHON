/**
 * Asking the AI to explain an unknown word, and what to show when it cannot.
 * The fallback always comes from the glossary (and the country pack): never a blank panel.
 */
import type { CountryPack, Equivalent, GlossaryTerm } from "../contracts";
import { normaliseTerm, suggest } from "./lookup";

export type ExplainOutcome =
  | { kind: "ok"; text: string }
  /** The server has AI explanations switched off (demo mode or no key): 503 NOT_CONFIGURED. */
  | { kind: "off" }
  /** Anything else went wrong: network, rate limit, AI error. */
  | { kind: "error" };

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

export async function requestExplanation(term: string, language: string, fetchImpl: Fetch = fetch): Promise<ExplainOutcome> {
  try {
    const r = await fetchImpl("/api/explain", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ term, language }),
    });
    const j = (await r.json().catch(() => null)) as { plain?: string; error?: { code?: string } } | null;
    if (r.ok && j?.plain) return { kind: "ok", text: j.plain };
    if (r.status === 503 || j?.error?.code === "NOT_CONFIGURED") return { kind: "off" };
    return { kind: "error" };
  } catch {
    return { kind: "error" };
  }
}

/** Whether the server can explain words at all, from the public runtime flags. */
export function explainAvailable(cfg: { tier: string; demo: boolean; aiConfigured: boolean } | null): boolean {
  if (!cfg) return true; // unknown: try, and handle the answer
  return cfg.aiConfigured && !(cfg.demo && cfg.tier !== "paid");
}

/** Words always worth showing when nothing closer matches. */
const STARTERS = ["ameli", "prefecture", "caf", "titre-de-sejour"];

export type FallbackEntry = { term: GlossaryTerm; equivalent?: Equivalent };

/** Closest glossary entries for a query: whole query, then each word, then starters. Never empty. */
export function fallbackEntries(query: string, glossary: GlossaryTerm[], packs: Record<string, CountryPack>, country: string, max = 3): FallbackEntry[] {
  const found: GlossaryTerm[] = [...suggest(query, glossary, max)];
  for (const w of normaliseTerm(query).split(" ").filter((x) => x.length >= 3)) {
    for (const t of suggest(w, glossary, max)) if (!found.includes(t)) found.push(t);
  }
  for (const id of STARTERS) {
    const t = glossary.find((x) => x.id === id);
    if (t && !found.includes(t)) found.push(t);
  }
  if (found.length < max) for (const t of glossary) if (!found.includes(t)) found.push(t);
  const pack = packs[country?.toUpperCase()];
  return found.slice(0, max).map((term) => {
    const eq = pack?.entries.find((e) => e.termId === term.id && e.status !== "none");
    return eq ? { term, equivalent: eq } : { term };
  });
}
