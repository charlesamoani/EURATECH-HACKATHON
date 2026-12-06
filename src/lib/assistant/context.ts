/**
 * The person's own context for Ask Cachet AI, kept apart from conversations.
 * - The profile (country, town, journey, arrival, permit) is long-term and is
 *   only ever changed by the person, on the Me page. A conversation never writes to it.
 * - The plan summary is rebuilt from the plan and the document checks each time.
 * - Conversation memory (earlier conversation titles) is off unless the person turns it on.
 * Nothing here guesses: a field the person did not give is "not given", never inferred.
 * Pure and client-safe: the browser and the server build the same personal snippets.
 */
import { z } from "zod";
import { allSteps, packs } from "../content";
import { StepStatus, type PlanStep, type Report } from "../contracts";
import { intentsOf } from "./intents";

const ISO = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** What the browser may send about the plan. Ids only; the text is rebuilt from the registry. */
export const PlanSummary = z.object({
  steps: z.array(z.object({ id: z.string().max(80), status: StepStatus, due: ISO.optional() })).max(60),
  checks: z.array(z.object({ packId: z.string().max(80), review: z.number().int().min(0).max(99), on: ISO })).max(5),
});
export type PlanSummary = z.infer<typeof PlanSummary>;

export type AssistantPrefs = { useProfile: boolean; memory: boolean };
export const DEFAULT_ASSISTANT_PREFS: AssistantPrefs = { useProfile: true, memory: false };

export function summarisePlan(plan: Pick<PlanStep, "id" | "status" | "dueDate" | "infoOnly">[], reports: Record<string, Pick<Report, "packId" | "reviewCount" | "createdOn">>): PlanSummary {
  return {
    steps: plan
      .filter((s) => !s.infoOnly)
      .slice(0, 60)
      .map((s) => ({ id: s.id, status: s.status, ...(s.dueDate ? { due: s.dueDate } : {}) })),
    checks: Object.values(reports)
      .sort((a, b) => b.createdOn.localeCompare(a.createdOn))
      .slice(0, 5)
      .map((r) => ({ packId: r.packId, review: r.reviewCount, on: r.createdOn })),
  };
}

type L = "en" | "fr";
const STATUS_WORDS: Record<L, Record<z.infer<typeof StepStatus>, string>> = {
  en: { todo: "not started", in_progress: "in progress", checked: "documents checked", done: "completed", blocked: "blocked", needs_review: "needs review" },
  fr: { todo: "pas commencée", in_progress: "en cours", checked: "documents contrôlés avec la liste", done: "terminée", blocked: "bloquée", needs_review: "à revoir" },
};
const W = {
  en: {
    date: (d: string) => `, with a date of ${d}`,
    step: (line: string) => `In your plan, ${line}.`,
    next: (lines: string) => `Your next open steps: ${lines}.`,
    progress: (done: number, all: number) => `You have completed ${done} of ${all} steps.`,
    blocked: (l: string) => ` Blocked: ${l}.`,
    review: (l: string) => ` Needs review: ${l}.`,
    check: (title: string, on: string, n: number) => `Your last check against the list "${title}", on ${on}, found ${n} items to review. It is not a decision: the office decides.`,
    is: "is",
  },
  fr: {
    date: (d: string) => `, avec une date au ${d}`,
    step: (line: string) => `Dans votre plan, ${line}.`,
    next: (lines: string) => `Vos prochaines étapes ouvertes : ${lines}.`,
    progress: (done: number, all: number) => `Vous avez terminé ${done} étapes sur ${all}.`,
    blocked: (l: string) => ` Bloquées : ${l}.`,
    review: (l: string) => ` À revoir : ${l}.`,
    check: (title: string, on: string, n: number) => `Votre dernier contrôle avec la liste « ${title} », le ${on}, a trouvé ${n} points à revoir. Ce n'est pas une décision : c'est le guichet qui décide.`,
    is: "est",
  },
} as const;

const titleOf = (id: string) => allSteps().find((s) => s.id === id)?.title.standard;


export type PersonalSnippet = { id: string; kind: "mine"; ref: string; text: string };

/**
 * Snippets about the person's own plan, built only from the summary and the registry:
 * the status of each matched step that is in the plan, and, when the question asks,
 * the next open steps, progress, or the last document check.
 */
export function personalSnippets(question: string, summary: PlanSummary | undefined, matchedStepIds: string[], locale: L = "en"): PersonalSnippet[] {
  if (!summary) return [];
  const w = W[locale];
  const intents = intentsOf(question);
  const steps = summary.steps.filter((s) => titleOf(s.id));
  const out: PersonalSnippet[] = [];
  const line = (s: PlanSummary["steps"][number]) => `"${titleOf(s.id)}" ${w.is} ${STATUS_WORDS[locale][s.status]}${s.due ? w.date(s.due) : ""}`;

  for (const id of matchedStepIds) {
    const s = steps.find((x) => x.id === id);
    if (s) out.push({ id: `me:step:${s.id}`, kind: "mine", ref: s.id, text: w.step(line(s)) });
  }
  const open = steps.filter((s) => s.status !== "done");
  if (intents.has("next") && open.length) {
    out.push({ id: "me:next", kind: "mine", ref: open[0].id, text: w.next(open.slice(0, 3).map(line).join("; ")) });
  }
  if (intents.has("progress") && steps.length) {
    const done = steps.filter((s) => s.status === "done").length;
    const blocked = steps.filter((s) => s.status === "blocked").map((s) => `"${titleOf(s.id)}"`);
    const review = steps.filter((s) => s.status === "needs_review").map((s) => `"${titleOf(s.id)}"`);
    out.push({
      id: "me:progress",
      kind: "mine",
      ref: "",
      text: `${w.progress(done, steps.length)}${blocked.length ? w.blocked(blocked.join(", ")) : ""}${review.length ? w.review(review.join(", ")) : ""}`,
    });
  }
  const last = summary.checks.find((c) => packs[c.packId]);
  if (last && intents.has("check")) {
    out.push({
      id: "me:check",
      kind: "mine",
      ref: last.packId,
      text: w.check(packs[last.packId].title, last.on, last.review),
    });
  }
  return out;
}

/** The profile fields Ask Cachet AI uses, for the "What Cachet uses" panel. Unknown stays unknown. */
export type ContextField = { key: "country" | "town" | "situation" | "arrival" | "permit" | "language"; value: string | null };

/** A permit or status sentence about the person must come from them. These would be guesses, and are refused in AI answers. */
export const STATUS_CLAIMS = [
  /\byou (?:are|seem to be|appear to be|must be) (?:undocumented|irregular|in an irregular situation|without (?:valid )?papers|illegal(?:ly)?|sans[- ]papiers)\b/i,
  /\bvous (?:êtes|etes|semblez être|semblez etre) (?:en situation irrégulière|en situation irreguliere|sans[- ]papiers|irrégulier|irregulier)\b/i,
];
