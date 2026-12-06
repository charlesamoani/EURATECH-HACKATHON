/**
 * The tools Ask Cachet AI can use, and who may use them.
 *
 * The model never calls a tool and never sees the database. Cachet's code reads the
 * question's intents (intents.ts) and runs the tools itself:
 * - "read" tools only read. Those marked "device" read the person's own data in their
 *   browser (rule 4: personal data stays on the device); those marked "server" read
 *   Cachet's public registry or the public directory, behind the API guard (same-site
 *   origin, rate limit, body size, schema validation).
 * - "propose" tools change nothing. They return a proposal that the page shows as a
 *   card; the person's own click is the confirmation, and only then does the plan
 *   change, on their device. A proposal is never reported as done.
 */
import { stripAccents } from "../engine/fuzzy";
import type { StepStatus } from "../contracts";
import type { Snippet } from "./retrieve";
import { intentsOf } from "./intents";
import { canBeTask, taskIdFor } from "./tasks";
import { topicById } from "./topics";

export type ToolSpec = { access: "read" | "propose"; runsOn: "device" | "server" | "both"; does: string };

export const TOOLS = {
  readProfile: { access: "read", runsOn: "device", does: "Country, town, situation, arrival and permit, only with 'Use my profile and plan' on." },
  readPlan: { access: "read", runsOn: "device", does: "The plan's steps, their status and dates, sent to the server as ids only." },
  readTaskStatus: { access: "read", runsOn: "both", does: "Where the person is on a step that matches the question (me:step snippets)." },
  readCheckResults: { access: "read", runsOn: "both", does: "The last document check: the list used, the date, the number of items to review." },
  searchOfficial: { access: "read", runsOn: "both", does: "Topics, glossary terms, steps and facts from Cachet's sourced registry." },
  compareCountry: { access: "read", runsOn: "both", does: "The closest equivalent of a French term in the person's country, marked draft or sourced." },
  searchServices: { access: "read", runsOn: "both", does: "Public services and associations from content/services.json, with their relation to Cachet." },
  openMap: { access: "read", runsOn: "server", does: "Offices near the person from the public directory, through /app/map and /api/places." },
  officialProcedure: { access: "read", runsOn: "both", does: "The official page for a topic, a step or a fact." },
  proposeTask: { access: "propose", runsOn: "device", does: "Offers to add a topic's task to the plan. Added only when the person presses the button." },
  proposeStatus: { access: "propose", runsOn: "device", does: "Offers to mark a step of the plan as completed or blocked. Changed only when the person presses the button." },
} as const satisfies Record<string, ToolSpec>;
export type ToolName = keyof typeof TOOLS;

export type Proposal =
  | { kind: "addTask"; topicId: string; taskId: string }
  | { kind: "setStatus"; stepId: string; status: Extract<StepStatus, "done" | "blocked"> };

export type ProposalContext = {
  /** The steps of the person's plan, with their status. Empty when there is no plan or it is not used. */
  plan: { id: string; status: StepStatus; title: string }[];
};

const norm = (s: string) => stripAccents(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Proposals for one answer, by fixed rules:
 * - a task from a matched topic that can be a task, when no step of the plan already
 *   answered the question and the plan has no step with the same title;
 * - a status change when the person says they did a step, or are stuck on one, and
 *   that step of their plan matched the question.
 * Nothing is proposed without a plan.
 */
export function proposalsFor(question: string, snippets: Pick<Snippet, "id" | "kind" | "ref">[], ctx: ProposalContext): Proposal[] {
  if (!ctx.plan.length) return [];
  const intents = intentsOf(question);
  const out: Proposal[] = [];
  const planIds = new Set(ctx.plan.map((p) => p.id));
  const matchedPlanSteps = snippets.filter((s) => (s.kind === "step" && planIds.has(s.ref)) || s.id.startsWith("me:step:")).map((s) => s.ref);

  if (intents.has("done") || intents.has("blocked")) {
    const status = intents.has("blocked") ? "blocked" : "done";
    const target = ctx.plan.find((p) => p.id === matchedPlanSteps[0]);
    if (target && target.status !== status) out.push({ kind: "setStatus", stepId: target.id, status });
    return out;
  }

  if (!matchedPlanSteps.length) {
    const titles = new Set(ctx.plan.map((p) => norm(p.title)));
    for (const s of snippets) {
      if (s.kind !== "topic") continue;
      const t = topicById(s.ref);
      if (!canBeTask(t)) continue;
      const taskId = taskIdFor(t.id);
      if (planIds.has(taskId) || titles.has(norm(t.task.en)) || titles.has(norm(t.task.fr))) continue;
      out.push({ kind: "addTask", topicId: t.id, taskId });
      break;
    }
  }
  return out;
}
