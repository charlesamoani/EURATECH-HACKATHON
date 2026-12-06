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
import { stripAccents } from "../engine/fuzzy";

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

const STATUS_WORDS: Record<z.infer<typeof StepStatus>, string> = {
  todo: "not started",
  in_progress: "in progress",
  checked: "documents checked",
  done: "completed",
  blocked: "blocked",
  needs_review: "needs review",
};

const titleOf = (id: string) => allSteps().find((s) => s.id === id)?.title.standard;

const has = (q: string, words: string[]) => {
  const n = ` ${stripAccents(q).toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
  return words.some((w) => n.includes(` ${w} `));
};
const NEXT_WORDS = ["next", "plan", "now", "first", "priority", "priorities", "todo", "start", "prochaine", "prochain", "etape", "etapes", "maintenant", "commencer", "after arriving"];
const PROGRESS_WORDS = ["progress", "done", "completed", "finished", "blocked", "status", "how far", "avancement", "termine", "bloque"];
const CHECK_WORDS = ["document", "documents", "papers", "dossier", "check", "checked", "checklist", "renewal", "renew", "pieces", "justificatifs", "verifier", "renouvellement"];

export type PersonalSnippet = { id: string; kind: "mine"; ref: string; text: string };

/**
 * Snippets about the person's own plan, built only from the summary and the registry:
 * the status of each matched step that is in the plan, and, when the question asks,
 * the next open steps, progress, or the last document check.
 */
export function personalSnippets(question: string, summary: PlanSummary | undefined, matchedStepIds: string[]): PersonalSnippet[] {
  if (!summary) return [];
  const steps = summary.steps.filter((s) => titleOf(s.id));
  const out: PersonalSnippet[] = [];
  const line = (s: PlanSummary["steps"][number]) => `"${titleOf(s.id)}" is ${STATUS_WORDS[s.status]}${s.due ? `, with a date of ${s.due}` : ""}`;

  for (const id of matchedStepIds) {
    const s = steps.find((x) => x.id === id);
    if (s) out.push({ id: `me:step:${s.id}`, kind: "mine", ref: s.id, text: `In your plan, ${line(s)}.` });
  }
  const open = steps.filter((s) => s.status !== "done");
  if (has(question, NEXT_WORDS) && open.length) {
    out.push({ id: "me:next", kind: "mine", ref: open[0].id, text: `Your next open steps: ${open.slice(0, 3).map(line).join("; ")}.` });
  }
  if (has(question, PROGRESS_WORDS) && steps.length) {
    const done = steps.filter((s) => s.status === "done").length;
    const blocked = steps.filter((s) => s.status === "blocked").map((s) => `"${titleOf(s.id)}"`);
    const review = steps.filter((s) => s.status === "needs_review").map((s) => `"${titleOf(s.id)}"`);
    out.push({
      id: "me:progress",
      kind: "mine",
      ref: "",
      text: `You have completed ${done} of ${steps.length} steps.${blocked.length ? ` Blocked: ${blocked.join(", ")}.` : ""}${review.length ? ` Needs review: ${review.join(", ")}.` : ""}`,
    });
  }
  const last = summary.checks.find((c) => packs[c.packId]);
  if (last && has(question, CHECK_WORDS)) {
    out.push({
      id: "me:check",
      kind: "mine",
      ref: last.packId,
      text: `Your last check against the list "${packs[last.packId].title}", on ${last.on}, found ${last.review} items to review. It is not a decision: the office decides.`,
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
