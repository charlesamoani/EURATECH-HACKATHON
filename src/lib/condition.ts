import type { Condition, Profile } from "./contracts";

/** Evaluate a content Condition against the profile. Deterministic. */
export function evalCondition(c: Condition | undefined, profile: Partial<Profile>): boolean {
  if (!c) return true;
  if ("all" in c) return c.all.every((x) => evalCondition(x, profile));
  if ("any" in c) return c.any.some((x) => evalCondition(x, profile));
  if ("not" in c) return !evalCondition(c.not, profile);
  const v = (profile as Record<string, unknown>)[c.field];
  if (c.exists !== undefined) return c.exists ? v !== undefined && v !== null && v !== "" : v === undefined || v === null || v === "";
  if (c.eq !== undefined) return v === c.eq;
  if (c.neq !== undefined) return v !== c.neq;
  if (c.in !== undefined) return c.in.includes(v as string | boolean);
  return true;
}

/** The profile fields a condition reads. */
export function conditionFields(c: Condition | undefined, out: Set<string> = new Set()): Set<string> {
  if (!c) return out;
  if ("all" in c) c.all.forEach((x) => conditionFields(x, out));
  else if ("any" in c) c.any.forEach((x) => conditionFields(x, out));
  else if ("not" in c) conditionFields(c.not, out);
  else out.add(c.field);
  return out;
}
