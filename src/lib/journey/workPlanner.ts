/**
 * Student-to-work date planner. Deterministic, no AI.
 * Never states a probability or a decision: it only compares inputs with the
 * published conditions (fact rece.eligibility) and lists dates.
 */
import type { Fact } from "../contracts";
import { addMonths } from "./dates";

export type WorkPlannerInput = {
  diplomaLevel?: "licence_pro" | "master_equiv" | "other";
  diplomaDate?: string;
  permitExpiry?: string;
  nationality: string;
  today: string;
};

export type WorkPlannerResult = {
  outcome: "may_qualify" | "not_yet" | "talk_to_a_person";
  reasons: string[];
  dates: { label: string; date: string }[];
  advice: string;
};

export function bilateralCountries(facts: Fact[]): string[] {
  const f = facts.find((x) => x.id === "rece.bilateral");
  return f?.value ? f.value.split(",").map((s) => s.trim().toUpperCase()) : [];
}

export function workPlanner(input: WorkPlannerInput, facts: Fact[]): WorkPlannerResult {
  const reasons: string[] = [];
  const dates: { label: string; date: string }[] = [];
  const advice = "Apply before your student permit ends.";
  const nat = input.nationality.toUpperCase();

  if (input.diplomaDate) dates.push({ label: "Diploma date + 12 months", date: addMonths(input.diplomaDate, 12) });
  if (input.permitExpiry) dates.push({ label: "Student permit ends", date: input.permitExpiry });

  const permitExpired = !!input.permitExpiry && input.permitExpiry < input.today;
  if (nat === "DZ") reasons.push("Algerian nationals follow a different agreement.");
  if (bilateralCountries(facts).includes(nat)) reasons.push("Your country may have a bilateral agreement (APS).");
  if (permitExpired) reasons.push("Your student permit end date has passed.");
  if (input.diplomaLevel === "other") reasons.push("Your diploma type is not on the published list.");
  if (reasons.length) return { outcome: "talk_to_a_person", reasons, dates, advice };

  if (!input.diplomaLevel || !input.diplomaDate) {
    return { outcome: "not_yet", reasons: ["Add your diploma type and date to see your dates."], dates, advice };
  }
  if (input.diplomaDate > input.today) {
    return { outcome: "not_yet", reasons: ["Your diploma date is in the future."], dates, advice };
  }
  const windowEnd = addMonths(input.diplomaDate, 12);
  if (windowEnd < input.today) {
    return { outcome: "talk_to_a_person", reasons: ["Your diploma is more than 12 months old."], dates, advice };
  }
  return {
    outcome: "may_qualify",
    reasons: ["Your diploma type and date match the published conditions.", "Your student permit is still valid."],
    dates,
    advice,
  };
}
