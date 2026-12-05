/** Loads and validates every content JSON file once. Pure data, no side effects. */
import factsJson from "@content/facts.json";
import glossaryJson from "@content/glossary.json";
import ghanaJson from "@content/equivalents/ghana.json";
import senegalJson from "@content/equivalents/sn.json";
import coteIvoireJson from "@content/equivalents/ci.json";
import cameroonJson from "@content/equivalents/cm.json";
import studentArrival from "@content/journeys/student-arrival.json";
import studentToWork from "@content/journeys/student-to-work.json";
import shortToLong from "@content/journeys/short-to-long.json";
import refugee from "@content/journeys/refugee-first-steps.json";
import worker from "@content/journeys/worker.json";
import family from "@content/journeys/family.json";
import renewalPack from "@content/packs/student_permit_renewal_lille.json";
import vlstsPack from "@content/packs/vlsts_validation.json";
import messagesEn from "@content/messages/en.json";
import playbooksJson from "@content/playbooks.json";
import {
  CountryPack,
  FactsFile,
  GlossaryFile,
  Journey,
  Pack,
  PlaybooksFile,
  RuleMessages,
  type JourneyId,
} from "./contracts";

export const facts = FactsFile.parse(factsJson);
export const glossary = GlossaryFile.parse(glossaryJson);
export const countryPacks: Record<string, CountryPack> = Object.fromEntries(
  [ghanaJson, senegalJson, coteIvoireJson, cameroonJson].map((j) => {
    const pack = CountryPack.parse(j);
    return [pack.country, pack];
  }),
);
export const journeys: Record<JourneyId, Journey> = Object.fromEntries(
  [studentArrival, studentToWork, shortToLong, refugee, worker, family].map((j) => {
    const parsed = Journey.parse(j);
    return [parsed.id, parsed];
  }),
) as Record<JourneyId, Journey>;
export const packs: Record<string, Pack> = Object.fromEntries(
  [renewalPack, vlstsPack].map((p) => {
    const parsed = Pack.parse(p);
    return [parsed.id, parsed];
  }),
);
export const ruleMessages = RuleMessages.parse(messagesEn);

export function allSteps() {
  return Object.values(journeys).flatMap((j) => j.steps);
}
export function findStep(id: string) {
  return allSteps().find((s) => s.id === id);
}

export const playbooks = PlaybooksFile.parse(playbooksJson).playbooks;
