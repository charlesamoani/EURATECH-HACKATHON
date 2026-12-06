/**
 * The assistant's rules. The code decides what may be said:
 * - a question with a red-flag term (a decision on the right to stay, a court, the police)
 *   stops here and goes to a person; no model is called;
 * - an AI answer may only reword the snippets it was given, must cite at least one,
 *   may not add a number, a link, a banned word, a red-flag term or a decision about
 *   the person's case. Anything else falls back to the snippets themselves.
 * Pure and client-safe: the server and the browser run the same checks.
 */
import { z } from "zod";
import { findBanned } from "../safety/copyLint";
import { scanRedFlags } from "../safety/redflags";
import type { Snippet } from "./retrieve";
import { PlanSummary, STATUS_CLAIMS } from "./context";

export const ASSISTANT_LANGS = ["en", "fr", "es", "ar", "zh", "pt"] as const;

export const AssistantIn = z.object({
  question: z.string().trim().min(2).max(600),
  /** Only what retrieval and the answer need. No name, no date of birth, no document. */
  situation: z.object({
    journey: z.string().max(40).optional(),
    nationality: z.string().length(2).optional(),
    arrival: z.enum(["before", "arrived"]).optional(),
    permitNow: z.string().max(40).optional(),
    /** Lille or elsewhere in France. The free-text town is never sent. */
    region: z.enum(["lille", "other"]).optional(),
  }),
  /** The plan as step ids and statuses, only when the person lets Ask Cachet AI use it. */
  plan: PlanSummary.optional(),
  /** Titles of earlier conversations, only when conversation memory is on. */
  earlier: z.array(z.string().max(80)).max(3).default([]),
  language: z.enum(ASSISTANT_LANGS).default("en"),
  /** The last turns, short, for follow-up questions. */
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(600) })).max(4).default([]),
});
export type AssistantIn = z.infer<typeof AssistantIn>;

export const AssistantOut = z.object({
  answer: z.string().min(1).max(1500),
  cites: z.array(z.string()).min(1).max(8),
  followUps: z.array(z.string().min(3).max(120)).max(3).default([]),
  /** The model says the snippets do not answer the question. */
  unsure: z.boolean().default(false),
});
export type AssistantOut = z.infer<typeof AssistantOut>;

export type AnswerCheck = { ok: true; out: AssistantOut } | { ok: false; reason: string };

const NUMBER = /\d+(?:[.,]\d+)*/g;
const numbers = (s: string) => (s.match(NUMBER) ?? []).map((n) => n.replace(",", "."));

/** Sentences that would decide the person's case. Cachet never does. */
const DECISIONS = [
  /\byou (?:are|will be|would be) (?:eligible|accepted|entitled|granted)\b/i,
  /\byour (?:application|request|file) will be (?:accepted|granted|refused)\b/i,
  /\bvous (?:êtes|etes|serez) (?:éligible|eligible|accepté|accepte|admis)\b/i,
  /\bvotre (?:demande|dossier) sera (?:acceptée?|refusée?)\b/i,
];

export function redFlagQuestion(question: string): string[] {
  return scanRedFlags(question);
}

export function checkAnswer(raw: unknown, snippets: Pick<Snippet, "id" | "text">[]): AnswerCheck {
  const parsed = AssistantOut.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: "schema" };
  const out = parsed.data;
  const byId = new Map(snippets.map((s) => [s.id, s]));
  const cites = [...new Set(out.cites)];
  for (const c of cites) if (!byId.has(c)) return { ok: false, reason: `unknown source ${c}` };
  const allowed = cites.flatMap((c) => numbers(byId.get(c)!.text));
  for (const n of numbers(out.answer)) if (!allowed.includes(n)) return { ok: false, reason: `number ${n} not in the cited sources` };
  for (const f of out.followUps) if (numbers(f).some((n) => !allowed.includes(n))) return { ok: false, reason: "number in a follow-up" };
  const all = [out.answer, ...out.followUps].join("\n");
  if (/https?:\/\/|www\./i.test(all)) return { ok: false, reason: "link" };
  if (findBanned(all).length) return { ok: false, reason: "banned word" };
  if (scanRedFlags(all).length) return { ok: false, reason: "red-flag term" };
  if (DECISIONS.some((r) => r.test(all))) return { ok: false, reason: "decision about the case" };
  if (STATUS_CLAIMS.some((r) => r.test(all))) return { ok: false, reason: "guess about the person's status" };
  return { ok: true, out: { ...out, cites } };
}

/** Deterministic follow-up questions from what was found. */
export function followUpsFor(snippets: Snippet[], locale: "en" | "fr", titleOf: (stepId: string) => string | undefined, frOf: (termId: string) => string | undefined): string[] {
  const out: string[] = [];
  for (const s of snippets) {
    if (out.length >= 3) break;
    if (s.kind === "step") {
      const title = titleOf(s.ref);
      if (title) out.push(locale === "fr" ? `Comment faire : ${title} ?` : `How do I do this: ${title}?`);
    } else if (s.kind === "term") {
      const fr = frOf(s.ref);
      if (fr) out.push(locale === "fr" ? `Où s'adresser pour ${fr} ?` : `Where do I go for ${fr}?`);
    }
  }
  return [...new Set(out)];
}
