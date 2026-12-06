/**
 * Optional AI layer over the "why this is on your path" lines.
 * The model may only reword and reorder the lines it is given. It cannot add
 * steps, facts or numbers. Its answer is parsed with Zod, then checked here:
 * same line ids (each once), every number and fact id already in that line,
 * no banned words, no large additions. Anything else falls back to the
 * deterministic lines. Pure and client-safe: the server route and the browser
 * both run the same check.
 */
import { z } from "zod";
import type { Issue, LetterResult } from "../contracts";
import type { WhyLine } from "../personalise";
import { findBanned } from "../safety/copyLint";
import { scanRedFlags } from "../safety/redflags";

export const WHY_MAX_LINES = 8;

export const RewordIn = z.object({
  language: z.enum(["en", "fr"]),
  lines: z
    .array(z.object({ id: z.string().min(1).max(40), text: z.string().min(1).max(400), facts: z.array(z.string().max(60)).max(10) }))
    .min(1)
    .max(WHY_MAX_LINES),
});
export type RewordIn = z.infer<typeof RewordIn>;

export const RewordOut = z.object({
  lines: z.array(z.object({ id: z.string(), text: z.string().min(1).max(400), facts: z.array(z.string()).optional() })).min(1).max(WHY_MAX_LINES),
});
export type RewordOut = z.infer<typeof RewordOut>;

type InLine = Pick<WhyLine, "id" | "text" | "facts">;
export type RewordCheck<T extends InLine> = { ok: true; lines: T[] } | { ok: false; reason: string };

const NUMBER = /\d+(?:[.,]\d+)*/g;
const FACT_TOKEN = /\{\{\s*fact:([^}\s]+)\s*\}\}/g;
const DOTTED_ID = /\b[a-z][a-z0-9-]*(?:\.[a-z0-9-]+)+\b/g;

function numbers(s: string): string[] {
  return (s.match(NUMBER) ?? []).map((n) => n.replace(",", "."));
}

/**
 * Check a model answer against the lines that were sent. On success the result
 * keeps each input line (steps, facts, fields) with only its text replaced, in
 * the model's order.
 */
export function checkReword<T extends InLine>(input: T[], raw: unknown, knownFactIds: Iterable<string> = []): RewordCheck<T> {
  const parsed = RewordOut.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: "schema" };
  const out = parsed.data.lines;
  const byId = new Map(input.map((l) => [l.id, l]));
  if (out.length !== input.length) return { ok: false, reason: "line count changed" };
  const seen = new Set<string>();
  const known = new Set(knownFactIds);
  const result: T[] = [];
  for (const o of out) {
    const src = byId.get(o.id);
    if (!src) return { ok: false, reason: `unknown line ${o.id}` };
    if (seen.has(o.id)) return { ok: false, reason: `line ${o.id} twice` };
    seen.add(o.id);

    // Numbers: every number in the new text was already in that line.
    const allowed = numbers(src.text);
    for (const n of numbers(o.text)) {
      const i = allowed.indexOf(n);
      if (i === -1) return { ok: false, reason: `new number ${n} in ${o.id}` };
      allowed.splice(i, 1);
    }
    // Fact ids: declared, tokenised or written out, they must belong to that line.
    const cited = [...(o.facts ?? []), ...[...o.text.matchAll(FACT_TOKEN)].map((m) => m[1]), ...(o.text.match(DOTTED_ID) ?? []).filter((x) => known.has(x))];
    for (const f of cited) if (!src.facts.includes(f)) return { ok: false, reason: `new fact ${f} in ${o.id}` };
    if (/https?:\/\//i.test(o.text) && !/https?:\/\//i.test(src.text)) return { ok: false, reason: `new link in ${o.id}` };
    if (findBanned(o.text).length) return { ok: false, reason: `banned word in ${o.id}` };
    if (o.text.length > src.text.length * 1.5 + 40) return { ok: false, reason: `too long ${o.id}` };
    result.push({ ...src, text: o.text.trim() });
  }
  return { ok: true, lines: result };
}

/** A saved letter or a reported problem that must go to a person, not to an AI. */
export function hasRedFlag(state: { letterSteps?: { result: Pick<LetterResult, "stop" | "redFlags"> }[]; issues?: Pick<Issue, "kind" | "note">[] }): boolean {
  if (state.letterSteps?.some((l) => l.result.stop || l.result.redFlags.length > 0)) return true;
  return !!state.issues?.some((i) => !!i.note && scanRedFlags(i.note).length > 0);
}

export type PersonalSource = "ai" | "rules";
export type PersonalReason = "red_flag" | "off" | "invalid" | "error";
export type PersonalOutcome = { lines: WhyLine[]; source: PersonalSource; reason?: PersonalReason };

/**
 * Ask the server to reword the lines, then check the answer here too.
 * A red flag stops before any request. AI off or any failure: the lines as they are.
 */
export async function rewordLines(
  lines: WhyLine[],
  opts: { language: "en" | "fr"; redFlag: boolean; aiAvailable: boolean; knownFactIds: Iterable<string>; fetchImpl?: typeof fetch },
): Promise<PersonalOutcome> {
  if (opts.redFlag) return { lines, source: "rules", reason: "red_flag" };
  if (!opts.aiAvailable) return { lines, source: "rules", reason: "off" };
  if (lines.length === 0) return { lines, source: "rules" };
  const doFetch = opts.fetchImpl ?? fetch;
  let res: Response;
  try {
    const body: RewordIn = { language: opts.language, lines: lines.slice(0, WHY_MAX_LINES).map(({ id, text, facts }) => ({ id, text, facts })) };
    res = await doFetch("/api/personalise", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    return { lines, source: "rules", reason: "error" };
  }
  if (res.status === 503) return { lines, source: "rules", reason: "off" };
  if (!res.ok) return { lines, source: "rules", reason: "error" };
  const json = await res.json().catch(() => null);
  const sent = lines.slice(0, WHY_MAX_LINES);
  const check = checkReword(sent, json, opts.knownFactIds);
  if (!check.ok) return { lines, source: "rules", reason: "invalid" };
  return { lines: [...check.lines, ...lines.slice(WHY_MAX_LINES)], source: "ai" };
}
