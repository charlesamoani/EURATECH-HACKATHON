/**
 * Deterministic red-flag scan (Seed D1). Matches case-insensitively on
 * accent-stripped text. Any hit stops drafting and shows the hand-off block.
 */
import { stripAccents } from "../engine/fuzzy";

export const RED_FLAG_TERMS = [
  "OQTF",
  "obligation de quitter le territoire",
  "refus de sejour",
  "refus de renouvellement",
  "retrait de titre",
  "delai de recours",
  "recours gracieux",
  "recours contentieux",
  "tribunal administratif",
  "cour nationale du droit d'asile",
  "CNDA",
  "audition libre",
  "garde a vue",
  "mise en demeure",
  "huissier",
  "commandement de payer",
  "assignation",
  "interdiction de retour",
  "interdiction du territoire",
  "assignation a residence",
  "retention administrative",
  "centre de retention",
  "transfert Dublin",
  "reglement Dublin",
  "decision de transfert",
  "fraude",
  "faux documents",
] as const;

/** "convocation" is a red flag only when the sender is one of these. */
export const CONVOCATION_SENDERS = ["police", "gendarmerie", "parquet", "tribunal"];

export function normalise(s: string): string {
  return stripAccents(s).toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ");
}

function contains(haystack: string, term: string): boolean {
  const t = normalise(term).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${t}([^a-z0-9]|$)`).test(haystack);
}

export function scanRedFlags(text: string, sender = ""): string[] {
  const hay = normalise(text);
  const hits: string[] = RED_FLAG_TERMS.filter((t) => contains(hay, t));
  const who = normalise(sender + " " + text.slice(0, 200));
  if (contains(hay, "convocation") && CONVOCATION_SENDERS.some((s) => contains(who, s))) hits.push("convocation");
  return [...new Set(hits)];
}
