/**
 * Country document rules: which languages a country's civil status
 * certificates come in. Deterministic; used by conditions and recommendations.
 */
import raw from "@content/countries/documents.json";
import { CountryDocsFile, type Confidence, type Journey, type Profile } from "./contracts";

export const countryDocs: CountryDocsFile = CountryDocsFile.parse(raw);

export function docRule(code: string | undefined) {
  return code ? countryDocs.countries[code.toUpperCase()] : undefined;
}

/** true: usually issued in French. false: not in French. undefined: unknown or it depends. */
export function civilDocsInFrench(code: string | undefined): boolean | undefined {
  const r = docRule(code);
  if (!r) return undefined;
  if (r.frenchVersion === "usual" || r.frenchVersion === "on_request") return true;
  if (r.frenchVersion === "no") return false;
  return undefined;
}

/** Profile plus derived fields that content conditions may test. */
export function withDerived(profile: Profile): Profile & { civilDocsInFrench?: boolean } {
  return { ...profile, civilDocsInFrench: civilDocsInFrench(profile.nationality) };
}

/** Confidence of the rule for one country: its own once checked, else the file's. */
export function civilDocsConfidence(code: string | undefined): Confidence {
  return docRule(code)?.confidence ?? countryDocs.confidence;
}

export const TRANSLATE_STEP_ID = "s03t-translate";

/**
 * Why the sworn translation step is not on this person's path, or null when it is
 * (or the journey has no such step). The step shows unless certificates from the
 * country are known to come in French, so "it depends" and unknown countries keep it.
 */
export function translationHidden(profile: Profile, journey: Journey): { country: string; confidence: Confidence } | null {
  if (!journey.steps.some((s) => s.id === TRANSLATE_STEP_ID)) return null;
  if (civilDocsInFrench(profile.nationality) !== true) return null;
  return { country: profile.nationality, confidence: civilDocsConfidence(profile.nationality) };
}
