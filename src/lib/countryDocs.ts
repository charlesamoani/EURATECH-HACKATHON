/**
 * Country document rules: which languages a country's civil status
 * certificates come in. Deterministic; used by conditions and recommendations.
 */
import raw from "@content/countries/documents.json";
import { CountryDocsFile, type Profile } from "./contracts";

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
