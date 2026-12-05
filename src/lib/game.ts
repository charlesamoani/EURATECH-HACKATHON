/**
 * Progress rewards. Points are a UI device only: they never stand for an
 * official status, a fee or a deadline. Everything is derived on the device.
 */
import type { PlanStep, Report } from "@/lib/contracts";
import { addDays } from "@/lib/journey/dates";

export const XP_PER_STEP = 50;
export const XP_PER_CHECK = 100;
export const XP_PER_LEVEL = 250;

export function xpFor(steps: PlanStep[], reports: Record<string, Report>): number {
  const stepXp = steps.filter((s) => s.status === "done").length * XP_PER_STEP;
  const checkXp = Object.values(reports).filter((r) => r.noBlockingIssues).length * XP_PER_CHECK;
  return stepXp + checkXp;
}

export function levelFor(xp: number) {
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const into = xp % XP_PER_LEVEL;
  return { level, into, next: XP_PER_LEVEL, pct: into / XP_PER_LEVEL };
}

/** Consecutive days up to today (or yesterday, so the streak survives until tonight). */
export function streakFor(days: string[], today: string): number {
  const set = new Set(days);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(cursor)) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

/** The seven days ending today, oldest first, with whether each was visited. */
export function weekFor(days: string[], today: string) {
  const set = new Set(days);
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6);
    return { day: d, visited: set.has(d), isToday: d === today };
  });
}
