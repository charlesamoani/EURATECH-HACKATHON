/**
 * Questions that ask for medical advice: a symptom, a diagnosis, a medicine or a dose.
 * Cachet explains how health cover and doctors work; it never says what an illness is
 * or what to take. These questions stop before any model and point to a doctor, a
 * pharmacist or the emergency numbers. Questions about cover, refunds or finding a
 * doctor are not caught. Pure and client-safe.
 */
import { stripAccents } from "../engine/fuzzy";

const SYMPTOMS = [
  "pain", "painful", "hurts", "hurt", "ache", "headache", "stomach ache", "fever", "cough", "coughing", "rash", "bleeding", "vomiting", "dizzy", "dizziness", "swollen", "infection", "lump", "breathless", "short of breath", "chest pain", "symptom", "symptoms", "unwell", "ill",
  "douleur", "douleurs", "mal a la", "mal au", "mal aux", "fievre", "toux", "je tousse", "saigne", "saignement", "vomis", "vertige", "vertiges", "gonfle", "symptome", "symptomes", "malade", "essoufflement",
];
const ME = ["i have", "i ve got", "i have got", "i feel", "i am", "i m", "my child has", "my baby has", "my son has", "my daughter has", "my wife has", "my husband has", "j ai", "je me sens", "je suis", "mon enfant a", "mon bebe a", "mon fils a", "ma fille a"];
const ADVICE = [
  "what illness", "what disease", "which disease", "diagnose", "diagnosis", "what medicine", "which medicine", "what medication", "which medication", "what dose", "how many pills", "antibiotic", "antibiotics",
  "quelle maladie", "quel medicament", "quels medicaments", "quelle dose", "antibiotique", "antibiotiques",
];
/** Only with a symptom word: "is it serious" alone is often about a permit or a letter. */
const WORRY = ["is it serious", "is this serious", "should i worry", "what should i take", "est ce grave", "c est grave", "que dois je prendre", "dois je m inquieter"];

const norm = (q: string) => ` ${stripAccents(q).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
const has = (n: string, list: string[]) => list.some((w) => n.includes(` ${w} `));

export function medicalAdviceQuestion(question: string): boolean {
  const n = norm(question);
  if (has(n, ADVICE)) return true;
  return has(n, SYMPTOMS) && (has(n, ME) || has(n, WORRY));
}
