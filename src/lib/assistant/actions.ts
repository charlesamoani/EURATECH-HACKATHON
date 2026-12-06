/**
 * Action cards under an answer: what the person can do next inside Cachet or on
 * an official site. Chosen by fixed rules from the snippets that answered and the
 * question's intents, never by the model. At most four: an emergency call first,
 * then what is missing to answer (a town, a plan), the Letter Scanner for a letter,
 * steps from the person's plan, a document check, the map and official sites.
 */
import type { JourneyId } from "../contracts";
import { packs } from "../content";
import { listFits } from "../engine/categories";
import { listingById } from "../services/data";
import { countsVisits } from "../services/listings";
import { PLACE_CAT_IDS } from "../places/places";
import { topicById } from "./topics";
import { intentsOf } from "./intents";
import type { Snippet } from "./retrieve";

export type ActionCard =
  | { kind: "step"; stepId: string }
  | { kind: "map"; cat: string }
  | { kind: "service"; listingId: string; external: boolean }
  | { kind: "check"; packId: string }
  | { kind: "emergency" }
  /** Read a letter with the Letter Scanner. */
  | { kind: "letter" }
  /** The answer needs a town Cachet does not have: search one on the map. */
  | { kind: "town" }
  /** The answer needs a plan the person has not made: set one up. */
  | { kind: "setup" };

export type ActionExtras = { question?: string; hasProfile?: boolean; hasTown?: boolean };

export function actionsFor(snippets: Pick<Snippet, "id" | "kind" | "ref">[], journey: JourneyId | undefined, planStepIds: string[], max = 4, extras: ActionExtras = {}): ActionCard[] {
  const out: ActionCard[] = [];
  const push = (a: ActionCard) => {
    if (out.length < max && !out.some((x) => JSON.stringify(x) === JSON.stringify(a))) out.push(a);
  };
  const topics = snippets.filter((s) => s.kind === "topic").map((s) => topicById(s.ref)).filter((t) => !!t);

  const intents = extras.question ? intentsOf(extras.question) : new Set();

  if (topics.some((t) => t.id === "emergency")) push({ kind: "emergency" });
  if (intents.has("nearby") && extras.hasTown === false) push({ kind: "town" });
  if (extras.hasProfile === false && (intents.has("next") || intents.has("progress") || intents.has("check") || intents.has("add") || intents.has("done"))) push({ kind: "setup" });
  if (intents.has("letter")) push({ kind: "letter" });
  // Steps of the person's own plan that the answer touched.
  for (const s of snippets) if (s.kind === "step" && planStepIds.includes(s.ref)) push({ kind: "step", stepId: s.ref });
  for (const s of snippets) if (s.kind === "mine" && (s.id.startsWith("me:step:") || s.id === "me:next") && planStepIds.includes(s.ref)) push({ kind: "step", stepId: s.ref });
  // A document check, when the answer is about one and a list fits the person.
  if (snippets.some((s) => s.kind === "mine" && s.id === "me:check")) {
    const packId = snippets.find((s) => s.id === "me:check")!.ref;
    if (packs[packId]) push({ kind: "check", packId });
  } else if (snippets.some((s) => s.kind === "topic" && s.ref === "permit-renewal") && journey) {
    // Only a renewal list written for the person's category: a list for everyone (VLS-TS confirmation) is not a renewal.
    const fit = Object.values(packs).find((p) => !p.appliesTo.includes("all") && listFits(p.appliesTo, journey));
    if (fit) push({ kind: "check", packId: fit.id });
  }
  // Offices near the person, and the public services the topics name.
  for (const t of topics) if (t.placeCat) push({ kind: "map", cat: t.placeCat });
  // A word that names a kind of office (CPAM, CAF, préfecture...) can be found on the map,
  // when the question is about the word itself (no topic answered: a topic's words are context).
  if (!topics.length)
    for (const s of snippets) {
      const cat = s.kind === "term" ? s.ref.replace(/-/g, "_") : "";
      if ((PLACE_CAT_IDS as string[]).includes(cat)) push({ kind: "map", cat });
    }
  for (const t of topics)
    for (const id of t.services) {
      const l = listingById(id);
      if (l) push({ kind: "service", listingId: l.id, external: !countsVisits(l) });
    }
  return out;
}
