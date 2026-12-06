/**
 * Local reader: understands a short description of what went wrong, in
 * English or French, with fixed keyword rules. Used offline, in demo mode and
 * whenever the AI is not available. It only fills enums; it decides nothing.
 */
import type { IssueDoc, IssueKind, IssueReason, SituationReading } from "./contracts";
import { scanRedFlags } from "./safety/redflags";

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

type Rule<T> = [RegExp, T];

const STEP_RULES: Rule<string>[] = [
  [/\bameli\b|carte vitale|\bsecu\b|securite sociale|health insurance|assurance maladie|cpam/, "s08-ameli"],
  [/\bcaf\b|\bapl\b|housing aid|aide au logement/, "s10-housing-aid"],
  [/\bbank\b|\brib\b|banque|compte bancaire/, "s07-bank"],
  [/prefecture|titre de sejour|residence permit|renew|renouvel/, "s15-renew"],
  [/\bofii\b/, "s11-ofii"],
  [/vls-?ts|validate (my )?visa|valider (mon )?visa/, "s06-vlsts"],
  [/\bcvec\b/, "s02-cvec"],
  [/enrol|inscription|scolarite/, "s04-enrol"],
  [/birth cert|acte de naissance|birth certificate/, "s03-birth"],
];

const DOC_RULES: Rule<IssueDoc>[] = [
  [/birth|naissance/, "birth_certificate"],
  [/passport|passeport/, "passport"],
  [/titre de sejour|residence permit|visa/, "residence_document"],
  [/address|domicile|adresse|quittance|electricity bill|facture/, "address_proof"],
  [/\brib\b|bank details|iban|releve d'identite/, "bank_details"],
  [/photo/, "photo"],
  [/enrol|scolarite|inscription certificate|certificat de scolarite/, "enrolment"],
];

const REASON_RULES: Rule<IssueReason>[] = [
  [/translat|tradu|not in french|pas en francais|in english|en anglais/, "not_translated"],
  [/parent|filiation|father|mother|pere|mere/, "missing_parents"],
  [/too old|old copy|recent|less than 3 months|moins de 3 mois|date de moins|expired|perime/, "too_old"],
  [/blurr|unreadable|illisible|flou|cut off|coupe|dark|sombre/, "unreadable"],
  [/original|photocop|copie simple|certified copy|copie certifiee/, "not_original"],
  [/name (does not|doesn't) match|wrong name|different name|nom different|nom ne correspond|spelling|orthographe/, "wrong_name"],
];

const KIND_RULES: Rule<IssueKind>[] = [
  [/reject|refus|rejet|denied|not accepted|pas accepte|invalid/, "doc_rejected"],
  [/asked (me )?for more|more documents|additional document|piece(s)? complementaire|demande de pieces|missing document/, "asked_more_docs"],
  [/missed|rate (mon|le) rendez|absent|could not go|n'ai pas pu aller/, "appointment_missed"],
  [/no (reply|answer|response|news)|stalled|stuck|waiting for weeks|pas de (reponse|nouvelles)|bloque|en attente|still pending/, "no_reply"],
];

function first<T>(rules: Rule<T>[], text: string): T | null {
  for (const [re, v] of rules) if (re.test(text)) return v;
  return null;
}

/** Read the person's words into the fixed Issue enums. */
export function readSituation(text: string, availableSteps?: string[]): SituationReading {
  const t = norm(text);
  // The step that stalled is the service named, not the document that caused it:
  // "my Ameli stalled because my birth certificate was rejected" -> Ameli.
  let stepId: string | null = null;
  for (const [re, id] of STEP_RULES) {
    if (re.test(t) && (!availableSteps || availableSteps.includes(id))) {
      stepId = id;
      break;
    }
  }
  if (stepId === "s10-housing-aid" && availableSteps && !availableSteps.includes(stepId) && availableSteps.includes("s10b-housing-aid"))
    stepId = "s10b-housing-aid";
  const doc = first(DOC_RULES, t);
  const reason = first(REASON_RULES, t) ?? "unknown";
  let kind = first(KIND_RULES, t);
  if (!kind) kind = doc || reason !== "unknown" ? "doc_rejected" : "other";
  const legalDecision = scanRedFlags(text).length > 0;
  const hits = [stepId, doc, reason !== "unknown" ? reason : null, kind !== "other" ? kind : null].filter(Boolean).length;
  return { stepId, kind, doc, reason, legalDecision, confidence: Math.min(0.9, 0.3 + hits * 0.15) };
}
