/**
 * What a question asks Cachet to do, found by fixed word lists in English and French
 * (accents and case ignored). The model never decides this: intents choose which
 * tools run and which action cards appear. Pure and client-safe.
 */
import { stripAccents } from "../engine/fuzzy";

export type Intent =
  /** "What should I do next / first?": the next open steps of the plan. */
  | "next"
  /** "How far am I?": completed and blocked steps. */
  | "progress"
  /** "Are my documents ready?": the last document check. */
  | "check"
  /** "Add this to my plan." */
  | "add"
  /** "I have done X": propose marking a step as completed. */
  | "done"
  /** "I am stuck on X": propose marking a step as blocked. */
  | "blocked"
  /** "Near me", "nearest": the map. */
  | "nearby"
  /** "I received a letter": the Letter Scanner. */
  | "letter";

const WORDS: Record<Intent, string[]> = {
  next: ["next", "what now", "first", "priority", "priorities", "to do list", "todo", "where do i start", "where to start", "just arrived", "after arriving", "prochaine", "prochain", "etape suivante", "maintenant", "par quoi commencer", "je viens d arriver", "commencer"],
  progress: ["progress", "how far", "what have i done", "completed", "finished", "what is blocked", "which steps are blocked", "blocked steps", "my status", "avancement", "ou j en suis", "termine", "ce qui est bloque", "etapes bloquees"],
  check: ["documents ready", "my documents", "my papers", "my dossier", "document check", "checklist", "checked", "renewal", "renew", "mes documents", "mes pieces", "mon dossier", "justificatifs", "renouvellement", "renouveler"],
  add: ["add to my plan", "add it to my plan", "add this to my plan", "add a task", "add to my tasks", "put it in my plan", "remind me", "ajoute", "ajouter a mon plan", "ajouter une tache", "mettre dans mon plan"],
  done: ["i have done", "i ve done", "i did", "i have finished", "i ve finished", "i finished", "i have completed", "i completed", "already done", "it is done", "i already", "i have opened", "i ve opened", "i opened", "i have registered", "i ve registered", "i registered", "i have paid", "i paid", "i have validated", "i validated", "i have received", "i got my", "mark as done", "mark it as done", "j ai fait", "c est fait", "j ai termine", "j ai fini", "j ai ouvert", "j ai paye", "j ai valide", "je me suis inscrit", "je me suis inscrite", "deja fait", "marquer comme fait"],
  blocked: ["i am stuck", "i m stuck", "stuck on", "i cannot", "i can t", "it does not work", "it doesn t work", "blocked on", "je suis bloque", "je suis bloquee", "je n arrive pas", "ca ne marche pas", "impossible de"],
  nearby: ["near me", "nearest", "closest", "nearby", "around me", "in my town", "in my city", "near my home", "pres de chez moi", "le plus proche", "la plus proche", "a cote de chez moi", "dans ma ville", "autour de moi"],
  letter: ["letter", "a letter", "official letter", "mail i received", "i received a", "courrier", "lettre", "j ai recu"],
};

export function normaliseQuestion(q: string): string {
  return ` ${stripAccents(q).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
}

export function intentsOf(question: string): Set<Intent> {
  const n = normaliseQuestion(question);
  const out = new Set<Intent>();
  for (const [intent, words] of Object.entries(WORDS) as [Intent, string[]][]) if (words.some((w) => n.includes(` ${w} `))) out.add(intent);
  // "I did X" wins over "blocked" only when nothing says it is stuck.
  if (out.has("blocked")) out.delete("done");
  return out;
}
