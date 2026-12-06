/**
 * Rerouting: turns reported problems into detour steps on the plan.
 * Pure and deterministic. The AI (or the local reader) only fills the Issue's
 * enums; the playbooks in content/playbooks.json decide which steps appear.
 */
import type { Fact, Issue, Playbook, PlanStep, Profile, StepStatus } from "./contracts";
import { evalCondition } from "./condition";
import { civilDocsInFrench } from "./countryDocs";
import { toShown } from "./facts";

export type ReplanInput = {
  steps: PlanStep[];
  issues: Issue[];
  playbooks: Playbook[];
  profile: Profile;
  facts: Fact[];
  statuses: Record<string, StepStatus>;
};

export const recoveryId = (issueId: string, key: string) => `fix-${issueId}-${key}`;

/** The detour steps one issue creates, before statuses are applied. */
export function detourFor(issue: Issue, stalled: PlanStep, playbooks: Playbook[], profile: Profile, facts: Fact[]): PlanStep[] {
  const book = playbooks.find((p) => p.kind === issue.kind) ?? playbooks.find((p) => p.kind === "other");
  if (!book) return [];
  const ctx = {
    reason: issue.reason,
    doc: issue.doc,
    stepId: issue.stepId,
    hasPack: !!stalled.packId,
    civilDocsInFrench: civilDocsInFrench(profile.nationality),
  } as unknown as Partial<Profile>;
  const picked = book.steps.filter((s) => evalCondition(s.when, ctx));
  return picked.map((s, i) => ({
    id: recoveryId(issue.id, s.key),
    journey: stalled.journey,
    phase: stalled.phase,
    icon: s.icon,
    title: s.title,
    why: s.why,
    how: s.how,
    where: s.where === "stalled" ? stalled.where : s.where,
    bring: [],
    facts: s.facts,
    words: s.words.length ? s.words : stalled.words,
    packId: s.key === "precheck" ? stalled.packId : undefined,
    dependsOn: i === 0 ? [] : [recoveryId(issue.id, picked[i - 1].key)],
    status: "todo",
    urgency: "none",
    needsFirst: [],
    factsToShow: s.facts
      .map((id) => facts.find((f) => f.id === id))
      .filter((f): f is Fact => !!f)
      .map(toShown),
    origin: "recovery",
    recoveryFor: { stepId: stalled.id, issueId: issue.id },
  }));
}

/** An issue is open while its stalled step is not done and some detour step is not done. */
export function openIssues(issues: Issue[], steps: PlanStep[]): Issue[] {
  return issues.filter((i) => steps.some((s) => s.recoveryFor?.issueId === i.id && s.status !== "done"));
}

/** Insert detour steps right before the step they unblock, and pause that step. */
export function replan({ steps, issues, playbooks, profile, facts, statuses }: ReplanInput): PlanStep[] {
  if (!issues.length) return steps;
  let out = [...steps];
  for (const issue of issues) {
    const idx = out.findIndex((s) => s.id === issue.stepId);
    if (idx < 0) continue;
    const stalled = out[idx];
    if (stalled.status === "done") continue;
    const detour = detourFor(issue, stalled, playbooks, profile, facts).map((d) => {
      const status = statuses[d.id] ?? "todo";
      const needsFirst = (d.dependsOn ?? []).filter((x) => (statuses[x] ?? "todo") !== "done");
      // A detour carries the urgency of the step it unblocks, but no date of its own.
      return { ...d, status, needsFirst, urgency: status === "done" ? ("none" as const) : stalled.urgency };
    });
    const open = detour.filter((d) => d.status !== "done");
    const paused: PlanStep = open.length
      ? { ...stalled, pausedBy: issue.id, needsFirst: [...new Set([...stalled.needsFirst, open[open.length - 1].id])] }
      : stalled;
    out = [...out.slice(0, idx), ...detour, paused, ...out.slice(idx + 1)];
  }
  return out;
}
