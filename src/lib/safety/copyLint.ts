/** Banned-words scan for rendered strings (CLAUDE.md rule 3, Seed D2). */
import { stripAccents } from "../engine/fuzzy";

export const BANNED_EN = [
  "compliant",
  "secure",
  "anonymous",
  "verified",
  "approved",
  "certified",
  "ready to send",
  "guarantee",
  "guaranteed",
  "100%",
  "EU-only",
  "zero-knowledge",
  "accepts no responsibility",
  "SecNumCloud",
];
export const BANNED_FR = ["conforme", "securise", "anonyme", "verifie", "approuve", "certifie", "pret a envoyer", "garanti", "garantie", "100 %", "decline toute responsabilite"];

export function findBanned(text: string): string[] {
  const hay = stripAccents(text).toLowerCase();
  const hits: string[] = [];
  for (const w of [...BANNED_EN, ...BANNED_FR]) {
    const t = stripAccents(w).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // word boundaries, but "100%" style tokens need a looser right edge
    const re = new RegExp(`(^|[^a-z0-9])${t}(?![a-z0-9])`, "i");
    if (re.test(hay)) hits.push(w);
  }
  return hits;
}

/** Collect every string value from a JSON-like value, skipping keys that are not rendered. */
export function collectStrings(v: unknown, skipKeys = new Set(["id", "sourceUrl", "url", "checkedOn", "checkedBy", "note", "hash", "termId", "messageKey"])): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap((x) => collectStrings(x, skipKeys));
  if (v && typeof v === "object")
    return Object.entries(v).flatMap(([k, x]) => (skipKeys.has(k) ? [] : collectStrings(x, skipKeys)));
  return [];
}
