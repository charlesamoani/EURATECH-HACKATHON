/**
 * Suggested questions for the Ask Cachet AI home screen, chosen by fixed rules from
 * the person's profile and progress. They are suggestions, not limits: the person can
 * ask anything. Each is an i18n key whose text is a question Cachet can answer from
 * its list (a test checks this). Pure and client-safe.
 */
import type { JourneyId, Profile } from "../contracts";

export const STARTER_KEYS = [
  "ask.st.first",
  "ask.st.admin",
  "ask.st.health",
  "ask.st.docs",
  "ask.st.payslip",
  "ask.st.cdi",
  "ask.st.contract",
  "ask.st.internship",
  "ask.st.caf",
  "ask.st.studenthealth",
  "ask.st.family",
  "ask.st.school",
  "ask.st.familyservices",
  "ask.st.renew",
  "ask.st.moving",
  "ask.st.letter",
  "ask.st.help",
  "ask.st.tax",
] as const;
export type StarterKey = (typeof STARTER_KEYS)[number];

const BY_JOURNEY: Record<JourneyId, StarterKey[]> = {
  "student-arrival": ["ask.st.internship", "ask.st.caf", "ask.st.studenthealth"],
  "student-to-work": ["ask.st.cdi", "ask.st.payslip", "ask.st.renew"],
  "short-to-long": ["ask.st.payslip", "ask.st.cdi", "ask.st.contract"],
  worker: ["ask.st.payslip", "ask.st.cdi", "ask.st.contract"],
  family: ["ask.st.family", "ask.st.school", "ask.st.familyservices"],
  "refugee-first-steps": ["ask.st.help", "ask.st.health", "ask.st.familyservices"],
  founder: ["ask.st.admin", "ask.st.tax", "ask.st.health"],
};

const NEW: StarterKey[] = ["ask.st.first", "ask.st.admin", "ask.st.health", "ask.st.docs"];
const SETTLED: StarterKey[] = ["ask.st.renew", "ask.st.moving", "ask.st.letter"];

export type Progress = { done: number; total: number };

/** "New" means not arrived yet, or nothing completed in the plan. Otherwise the person is settling in. */
export function startersFor(profile: Pick<Profile, "journey" | "arrival"> | null, progress: Progress, max = 4): StarterKey[] {
  if (!profile) return [];
  const isNew = profile.arrival !== "arrived" || progress.done === 0;
  const lists = isNew ? [NEW.slice(0, 2), BY_JOURNEY[profile.journey] ?? [], NEW.slice(2)] : [BY_JOURNEY[profile.journey] ?? [], SETTLED];
  return [...new Set(lists.flat())].slice(0, max);
}
