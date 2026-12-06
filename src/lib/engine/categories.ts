/**
 * Who a document list is written for, from the person's journey.
 * Used to say "this list is written for students" when it does not match:
 * it never removes a rule, so the check stays the same for everyone.
 */
import type { JourneyId, UserCategory } from "../contracts";

const BY_JOURNEY: Record<JourneyId, UserCategory> = {
  "student-arrival": "student",
  "student-to-work": "employee",
  "short-to-long": "all",
  "refugee-first-steps": "refugee",
  worker: "employee",
  family: "family",
  founder: "entrepreneur",
};

export function categoryOf(journey: JourneyId | undefined): UserCategory {
  return journey ? BY_JOURNEY[journey] : "all";
}

/** True when a list written for `appliesTo` is meant for this person. */
export function listFits(appliesTo: UserCategory[], journey: JourneyId | undefined): boolean {
  if (appliesTo.includes("all")) return true;
  const c = categoryOf(journey);
  // A student moving to work still renews on the student list until the change of status.
  if (journey === "student-to-work" && appliesTo.includes("student")) return true;
  return appliesTo.includes(c);
}
