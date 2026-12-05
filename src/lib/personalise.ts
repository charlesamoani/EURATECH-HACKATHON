/**
 * "Why this is on your path": a pure function from (profile, plan, facts) to a
 * short list of lines. Each line names the steps it explains, the fact ids it
 * cites and the profile fields that triggered it. The code decides every line;
 * an optional AI layer (src/lib/ai/whyLines.ts) may only reword and reorder them.
 * Figures come from facts only, and only when the fact may show a figure.
 */
import type { Fact, Language, PlanStep, Profile } from "./contracts";
import { translate, type I18nKey } from "@/i18n";
import { countryName } from "./countries";
import { conditionFields } from "./condition";
import { civilDocsInFrench, TRANSLATE_STEP_ID } from "./countryDocs";
import { factDisplay } from "./facts";

export type WhyField =
  | "nationality"
  | "euEeaCh"
  | "permitNow"
  | "permitExpiry"
  | "region"
  | "housing"
  | "isMeansTestedScholar"
  | "frenchLevel"
  | "journey";

export type WhyLine = {
  /** Stable id of the rule that produced the line. */
  id: string;
  text: string;
  facts: string[];
  fields: WhyField[];
  stepIds: string[];
};

type Ctx = {
  profile: Profile;
  plan: PlanStep[];
  facts: Fact[];
  lang: Language;
};

const URGENCY: Record<PlanStep["urgency"], number> = { overdue: 0, hard_soon: 1, soon: 2, none: 3 };
const open = (s: PlanStep) => s.status !== "done" && s.status !== "checked";

function stepsCiting(ctx: Ctx, factId: string): PlanStep[] {
  return ctx.plan.filter((s) => s.facts.includes(factId));
}

function figure(ctx: Ctx, factId: string): string {
  const f = ctx.facts.find((x) => x.id === factId);
  return f ? factDisplay(f) : "";
}

/**
 * fig: the figure goes at the end in brackets. figInline: the figure fills {fig}
 * inside the sentence, and `${key}.nofig` is used when the fact may not show one.
 */
function line(
  ctx: Ctx,
  id: string,
  key: I18nKey,
  opts: { vars?: Record<string, string>; fig?: string; figInline?: string; facts: string[]; fields: WhyField[]; steps: PlanStep[] },
): WhyLine {
  let text: string;
  if (opts.figInline) {
    const fig = figure(ctx, opts.figInline);
    text = fig ? `${translate(ctx.lang, key, { ...opts.vars, fig })}.` : `${translate(ctx.lang, `${key}.nofig` as I18nKey, opts.vars)}.`;
  } else {
    const base = translate(ctx.lang, key, opts.vars);
    const fig = opts.fig ? figure(ctx, opts.fig) : "";
    text = fig ? `${base} (${fig}).` : `${base}.`;
  }
  return {
    id,
    text,
    facts: [...new Set(opts.facts)],
    fields: [...new Set(opts.fields)],
    stepIds: opts.steps.map((s) => s.id),
  };
}

type Rule = (ctx: Ctx) => WhyLine | null;

const RULES: Rule[] = [
  // Permit type: the visa confirmation, or the renewal.
  (ctx) => {
    const steps = stepsCiting(ctx, "vlsts.deadline");
    if (!steps.length) return null;
    const key: I18nKey = ctx.profile.permitNow === "vlsts_student" ? "why.permit.vlsts" : "why.permit.unsure";
    return line(ctx, "permit.visa", key, { fig: "vlsts.deadline", facts: ["vlsts.deadline"], fields: ["permitNow"], steps });
  },
  (ctx) => {
    const steps = stepsCiting(ctx, "permit.window");
    if (!steps.length) return null;
    const fields: WhyField[] = ["permitNow"];
    if (ctx.profile.permitExpiry) fields.push("permitExpiry");
    return line(ctx, "permit.renew", "why.permit.renew", { fig: "permit.window", facts: ["permit.window"], fields, steps });
  },
  // Country: the sworn translation. A francophone profile gets no line here.
  (ctx) => {
    const steps = ctx.plan.filter((s) => s.id === TRANSLATE_STEP_ID);
    if (!steps.length) return null;
    const inFrench = civilDocsInFrench(ctx.profile.nationality);
    if (inFrench === true) return null;
    const vars = { country: countryName(ctx.profile.nationality, ctx.lang) };
    const key: I18nKey = inFrench === false ? "why.country.translate" : "why.country.unsure";
    return line(ctx, "country.translate", key, { vars, facts: steps.flatMap((s) => s.facts), fields: ["nationality"], steps });
  },
  // Region: local steps.
  (ctx) => {
    const steps = ctx.plan.filter((s) => s.localOnly || conditionFields(s.appliesIf).has("region"));
    if (!steps.length) return null;
    const key: I18nKey = ctx.profile.region === "lille" ? "why.region.lille" : "why.region.other";
    return line(ctx, "region", key, { facts: steps.flatMap((s) => s.facts), fields: ["region"], steps });
  },
  // Housing: home insurance for tenants and CROUS residents.
  (ctx) => {
    const h = ctx.profile.housing;
    if (h !== "tenant" && h !== "crous") return null;
    const steps = stepsCiting(ctx, "tenant.insurance");
    if (!steps.length) return null;
    return line(ctx, "housing", h === "tenant" ? "why.housing.tenant" : "why.housing.crous", { facts: ["tenant.insurance"], fields: ["housing"], steps });
  },
  // Country and scholarship: housing aid.
  (ctx) => {
    const steps = stepsCiting(ctx, "apl.change");
    if (!steps.length) return null;
    if (ctx.profile.isMeansTestedScholar === true)
      return line(ctx, "aid", "why.aid.scholar", { facts: ["apl.change"], fields: ["isMeansTestedScholar"], steps });
    if (!ctx.profile.euEeaCh) return line(ctx, "aid", "why.aid.noapl", { figInline: "apl.change", facts: ["apl.change"], fields: ["euEeaCh", "isMeansTestedScholar"], steps });
    return null;
  },
  // Student or working.
  (ctx) => {
    if (ctx.profile.journey === "student-arrival") {
      const steps = stepsCiting(ctx, "work.during-studies");
      if (!steps.length) return null;
      return line(ctx, "status", "why.status.student", { fig: "work.during-studies", facts: ["work.during-studies"], fields: ["journey"], steps });
    }
    if (ctx.profile.journey === "student-to-work") {
      const steps = [...new Set([...stepsCiting(ctx, "rece.duration"), ...stepsCiting(ctx, "rece.work")])];
      if (!steps.length) return null;
      return line(ctx, "status", "why.status.work", { fig: "rece.duration", facts: ["rece.duration", "rece.work"], fields: ["journey"], steps });
    }
    return null;
  },
  (ctx) => {
    if (ctx.profile.journey !== "student-arrival" || ctx.profile.permitNow !== "vlsts_student") return null;
    if (!ctx.facts.some((f) => f.id === "cir.student-exempt")) return null;
    return line(ctx, "status.cir", "why.status.cir", { facts: ["cir.student-exempt"], fields: ["journey", "permitNow"], steps: [] });
  },
  // French level: in-person steps where French is spoken at the counter.
  (ctx) => {
    const lvl = ctx.profile.frenchLevel;
    if (lvl !== "beginner" && lvl !== "intermediate") return null;
    const steps = ctx.plan.filter((s) => open(s) && s.where.kind === "in_person");
    if (!steps.length) return null;
    return line(ctx, "french", "why.french", { facts: [], fields: ["frenchLevel"], steps });
  },
];

/** Lines tied to the most urgent open step come first; then rule order. */
function rank(ctx: Ctx, l: WhyLine, order: number): number {
  const steps = ctx.plan.filter((s) => l.stepIds.includes(s.id) && open(s));
  if (!steps.length) return 1e9 + order;
  const best = Math.min(
    ...steps.map((s) => {
      const days = s.dueDate ? Math.round(Date.parse(s.dueDate) / 86_400_000) : 99_999;
      return URGENCY[s.urgency] * 1e6 + days;
    }),
  );
  return best * 100 + order;
}

export function personalise(profile: Profile, plan: PlanStep[], facts: Fact[], opts: { language?: Language } = {}): WhyLine[] {
  const ctx: Ctx = { profile, plan, facts, lang: opts.language ?? profile.language };
  const out = RULES.map((r, i) => ({ l: r(ctx), i })).filter((x): x is { l: WhyLine; i: number } => x.l !== null);
  return out.sort((a, b) => rank(ctx, a.l, a.i) - rank(ctx, b.l, b.i)).map((x) => x.l);
}

/** Lines that explain one step, for the step card. */
export function whyForStep(lines: WhyLine[], stepId: string): WhyLine[] {
  return lines.filter((l) => l.stepIds.includes(stepId));
}

/** The dashboard block: the first three. */
export function pathInThreeLines(lines: WhyLine[]): WhyLine[] {
  return lines.slice(0, 3);
}
