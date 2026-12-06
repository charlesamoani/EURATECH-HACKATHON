/**
 * What changed in the plan when the profile changed. Pure, so it can be tested and
 * explained: steps added, steps removed, and dates that moved. Dates only ever come
 * from the steps' own rules (computeDue); nothing here creates a deadline.
 */
import type { Profile } from "../contracts";

/** Profile fields that can change which steps apply or when they are due. Display settings are left out. */
export const PLAN_FIELDS = [
  "journey",
  "nationality",
  "euEeaCh",
  "arrival",
  "arrivalDate",
  "permitNow",
  "permitExpiry",
  "region",
  "city",
  "housing",
  "frenchLevel",
  "isMeansTestedScholar",
  "resources",
  "diplomaLevel",
  "diplomaDate",
  "filedRenewalOn",
] as const satisfies readonly (keyof Profile)[];
export type PlanField = (typeof PLAN_FIELDS)[number];

export type PlanChange = {
  on: string;
  fields: PlanField[];
  added: string[];
  removed: string[];
  moved: { id: string; from?: string; to?: string }[];
};

export function changedFields(before: Profile, after: Profile): PlanField[] {
  return PLAN_FIELDS.filter((f) => (before[f] ?? null) !== (after[f] ?? null));
}

type Dated = { id: string; dueDate?: string };

export function diffPlans(before: Dated[], after: Dated[]): Pick<PlanChange, "added" | "removed" | "moved"> {
  const was = new Map(before.map((s) => [s.id, s]));
  const now = new Map(after.map((s) => [s.id, s]));
  const added = after.filter((s) => !was.has(s.id)).map((s) => s.id);
  const removed = before.filter((s) => !now.has(s.id)).map((s) => s.id);
  const moved = after
    .filter((s) => was.has(s.id) && was.get(s.id)!.dueDate !== s.dueDate)
    .map((s) => ({ id: s.id, from: was.get(s.id)!.dueDate, to: s.dueDate }));
  return { added, removed, moved };
}
