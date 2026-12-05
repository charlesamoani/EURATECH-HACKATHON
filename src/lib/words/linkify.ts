/**
 * Find glossary terms inside a piece of step copy, so the UI can make each one
 * tappable. Pure: text in, segments out.
 *
 * - Accent-insensitive ("prefecture" finds "préfecture"), folded one character at a
 *   time so positions in the original text are kept.
 * - Whole words only; the longest term wins ("attestation d'hébergement" before
 *   "attestation"); matches never overlap.
 * - All-capital short forms (CAF, APL, RIB) match only in capitals, so "ter" in a
 *   word is not "TER".
 * - A simple trailing "s" is accepted for lower-case terms ("préfectures").
 * - Nothing inside a web address or a hyphenated word ("etudiant-etranger.ameli.fr").
 * - Each term is linked once: the first time it appears. Pass the same `seen` set
 *   to several calls to link a term once across a whole step.
 */
import type { GlossaryTerm } from "../contracts";

export type Segment = { text: string; termId?: string };

type Pattern = { folded: string; termId: string; caseSensitive: boolean; plural: boolean };

const WORD = /[\p{L}\p{N}]/u;

function foldChar(c: string, keepCase: boolean): string {
  let f = c.normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (f.length !== 1) f = c;
  if (f === "’" || f === "‘") f = "'";
  if (f === "‑" || f === "‐") f = "-";
  return keepCase ? f : f.toLowerCase();
}

/** Fold a string; the result has the same length as the input. */
export function fold(s: string, keepCase = false): string {
  let out = "";
  for (const c of s) {
    const f = foldChar(c, keepCase);
    // astral characters are two UTF-16 units: keep the length by padding
    out += c.length === 2 ? f.padEnd(2, f) : f;
  }
  return out;
}

const isAcronym = (s: string) => /^[A-Z][A-Z0-9-]+$/.test(s);

const cache = new WeakMap<GlossaryTerm[], Pattern[]>();

export function patternsFor(glossary: GlossaryTerm[]): Pattern[] {
  const hit = cache.get(glossary);
  if (hit) return hit;
  const out: Pattern[] = [];
  for (const t of glossary) {
    if (t.link === false || t.redFlag) continue;
    for (const surface of new Set([t.fr, ...(t.forms ?? [])])) {
      const s = surface.trim();
      if (s.length < 3) continue;
      const cs = isAcronym(s);
      out.push({ folded: fold(s, cs), termId: t.id, caseSensitive: cs, plural: !cs && !/s$/i.test(s) });
    }
  }
  out.sort((a, b) => b.folded.length - a.folded.length);
  cache.set(glossary, out);
  return out;
}

// Not inside a web address or a longer hyphenated word: "etudiant-etranger.ameli.fr" links nothing.
const JOINER = /[./@\-_]/;
const boundaryBefore = (text: string, i: number) => i === 0 || (!WORD.test(text[i - 1]) && !JOINER.test(text[i - 1]));
const boundaryAfter = (text: string, j: number) =>
  j >= text.length || (!WORD.test(text[j]) && !(JOINER.test(text[j]) && j + 1 < text.length && WORD.test(text[j + 1])));

/** Every match, in order, before the once-per-term rule. */
export function findTerms(text: string, glossary: GlossaryTerm[]): { start: number; end: number; termId: string }[] {
  const pats = patternsFor(glossary);
  const lower = fold(text);
  const exact = fold(text, true);
  const found: { start: number; end: number; termId: string }[] = [];
  let i = 0;
  while (i < text.length) {
    if (!boundaryBefore(text, i) || !WORD.test(text[i])) {
      i++;
      continue;
    }
    let matched: { end: number; termId: string } | null = null;
    for (const p of pats) {
      const hay = p.caseSensitive ? exact : lower;
      if (!hay.startsWith(p.folded, i)) continue;
      let end = i + p.folded.length;
      if (p.plural && hay[end] === "s" && boundaryAfter(text, end + 1)) end += 1;
      if (!boundaryAfter(text, end)) continue;
      matched = { end, termId: p.termId };
      break; // patterns are longest first
    }
    if (matched) {
      found.push({ start: i, ...matched });
      i = matched.end;
    } else i++;
  }
  return found;
}

export function linkify(text: string, glossary: GlossaryTerm[], seen: Set<string> = new Set()): Segment[] {
  const segs: Segment[] = [];
  let at = 0;
  for (const m of findTerms(text, glossary)) {
    if (seen.has(m.termId)) continue;
    seen.add(m.termId);
    if (m.start > at) segs.push({ text: text.slice(at, m.start) });
    segs.push({ text: text.slice(m.start, m.end), termId: m.termId });
    at = m.end;
  }
  if (at < text.length || segs.length === 0) segs.push({ text: text.slice(at) });
  return segs;
}

/** Term ids mentioned in a text (all of them, not only the first per term). */
export function termsIn(text: string, glossary: GlossaryTerm[]): string[] {
  return [...new Set(findTerms(text, glossary).map((m) => m.termId))];
}
