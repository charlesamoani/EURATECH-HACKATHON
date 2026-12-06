/**
 * Pure planner: (profile, journeys, facts, today) -> PlanStep[].
 * Never reads uploaded documents and never calls the AI.
 */
import type { Fact, Journey, JourneyId, Phase, PlanStep, Profile, Step, StepStatus } from "../contracts";
import { evalCondition } from "../condition";
import { withDerived } from "../countryDocs";
import { toShown } from "../facts";
import { addDays, addMonths, daysBetween } from "./dates";

export const PHASES: Phase[] = ["before_flight", "first_week", "first_month", "settling_in"];

export type PlanOptions = {
  statuses?: Record<string, StepStatus>;
  /** Steps that only appear on request (s11-ofii) and were added. */
  requested?: string[];
};

export function computeDue(step: Step, profile: Profile): { dueDate?: string; windowEnd?: string } {
  if (!step.due) return {};
  const base = profile[step.due.from];
  if (!base) return {};
  // Before-flight steps have no meaningful deadline once you have arrived.
  if (profile.arrival === "arrived" && step.phase === "before_flight") return {};
  let d = base;
  if (step.due.offsetMonths) d = addMonths(d, step.due.offsetMonths);
  if (step.due.offsetDays) d = addDays(d, step.due.offsetDays);
  const windowEnd = step.due.windowEndMonths !== undefined ? addMonths(base, step.due.windowEndMonths) : undefined;
  return { dueDate: d, windowEnd };
}

export function urgencyFor(dueDate: string | undefined, hard: boolean, today: string, status: StepStatus): PlanStep["urgency"] {
  if (!dueDate || status === "done") return "none";
  const left = daysBetween(today, dueDate);
  if (left < 0) return "overdue";
  if (hard && left <= 21) return "hard_soon";
  if (left <= 14) return "soon";
  return "none";
}

export function plan(
  profile: Profile,
  journeys: Partial<Record<JourneyId, Journey>>,
  facts: Fact[],
  today: string,
  opts: PlanOptions = {},
): PlanStep[] {
  const journey = journeys[profile.journey];
  if (!journey) return [];
  const statuses = opts.statuses ?? {};
  const requested = new Set(opts.requested ?? []);

  const ctx = withDerived(profile);
  const kept = journey.steps.filter((s) => {
    if (s.onlyOnRequest && !requested.has(s.id)) return false;
    if (!evalCondition(s.appliesIf, ctx)) return false;
    if (s.hiddenIf && evalCondition(s.hiddenIf, ctx)) return false;
    return true;
  });
  const keptIds = new Set(kept.map((s) => s.id));

  const out: PlanStep[] = kept.map((s) => {
    const status = statuses[s.id] ?? "todo";
    const { dueDate, windowEnd } = computeDue(s, profile);
    const factsToShow = s.facts
      .map((id) => facts.find((f) => f.id === id))
      .filter((f): f is Fact => !!f)
      .map(toShown);
    const needsFirst = (s.dependsOn ?? []).filter((d) => keptIds.has(d) && statuses[d] !== "done");
    return {
      ...s,
      status,
      dueDate,
      windowEnd,
      urgency: urgencyFor(dueDate, !!s.due?.hard, today, status),
      needsFirst,
      factsToShow,
      origin: "journey",
    };
  });

  return out.sort((a, b) => {
    const p = PHASES.indexOf(a.phase) - PHASES.indexOf(b.phase);
    if (p !== 0) return p;
    if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
    if (a.dueDate && !b.dueDate) return -1;
    if (!a.dueDate && b.dueDate) return 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

const URGENCY_RANK: Record<PlanStep["urgency"], number> = { overdue: 0, hard_soon: 1, soon: 2, none: 3 };

/** The most urgent step that is not finished. Ready steps (no needsFirst) win ties. */
export function nextStep(steps: PlanStep[]): PlanStep | undefined {
  return rankOpen(steps)[0];
}

/** The steps that follow the next one, in the same order (Today's "Coming up"). */
export function comingUp(steps: PlanStep[], max = 3): PlanStep[] {
  return rankOpen(steps).slice(1, 1 + max);
}

/** Open steps, most urgent first. */
export function rankOpen(steps: PlanStep[]): PlanStep[] {
  // A paused step waits for its detour; the detour steps carry its urgency.
  const open = steps.filter((s) => s.status !== "done" && s.status !== "checked" && !s.pausedBy);
  return [...open].sort((a, b) => {
    const u = URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency];
    if (u !== 0) return u;
    const r = (a.needsFirst.length ? 1 : 0) - (b.needsFirst.length ? 1 : 0);
    if (r !== 0) return r;
    // A ready detour step goes before other steps of the same urgency: it unblocks one.
    const d = (a.origin === "recovery" ? 0 : 1) - (b.origin === "recovery" ? 0 : 1);
    if (d !== 0) return d;
    if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
    if (a.dueDate && !b.dueDate) return -1;
    if (!a.dueDate && b.dueDate) return 1;
    return steps.indexOf(a) - steps.indexOf(b);
  });
}

export function upcomingDeadlines(steps: PlanStep[], max = 3): PlanStep[] {
  return steps
    .filter((s) => s.dueDate && s.status !== "done")
    .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1))
    .slice(0, max);
}

export function phaseProgress(steps: PlanStep[]) {
  return PHASES.map((phase) => {
    const inPhase = steps.filter((s) => s.phase === phase);
    const done = inPhase.filter((s) => s.status === "done").length;
    return { phase, total: inPhase.length, done, complete: inPhase.length > 0 && done === inPhase.length };
  });
}
