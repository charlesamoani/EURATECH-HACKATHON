/**
 * Which steps each glossary term appears in: a step's `words` list, plus any
 * mention of the term in its copy (title, why, how, where, bring). Journey steps
 * use their id; playbook steps use "playbookId/key". Pure; the result is stored
 * in content/glossary.json by `npm run glossary:steps` and checked by a test.
 */
import type { Copy, GlossaryTerm } from "../contracts";
import { termsIn } from "./linkify";

type HowLists = { guided: string[]; standard: string[]; expert?: string[] };
export type StepText = { id: string; words?: string[]; title: Copy; why: Copy; how: HowLists; extra?: string[] };

function texts(s: StepText): string[] {
  const c = (x: Copy) => [x.guided, x.standard, x.expert ?? ""];
  return [...c(s.title), ...c(s.why), ...s.how.guided, ...s.how.standard, ...(s.how.expert ?? []), ...(s.extra ?? [])];
}

export function termSteps(glossary: GlossaryTerm[], steps: StepText[]): Record<string, string[]> {
  const out: Record<string, string[]> = Object.fromEntries(glossary.map((t) => [t.id, []]));
  for (const s of steps) {
    const ids = new Set(s.words ?? []);
    for (const tx of texts(s)) for (const id of termsIn(tx, glossary)) ids.add(id);
    for (const id of ids) if (out[id] && !out[id].includes(s.id)) out[id].push(s.id);
  }
  return out;
}

type JourneyStepLike = StepText & { where: { label: string }; bring: { label: string }[] };
type PlaybookLike = { id: string; steps: (Omit<StepText, "id"> & { key: string; where: "stalled" | { label: string } })[] };

/** Every journey and playbook step as plain text, for termSteps. */
export function allStepTexts(journeySteps: JourneyStepLike[], playbooks: PlaybookLike[]): StepText[] {
  return [
    ...journeySteps.map((s) => ({ ...s, extra: [s.where.label, ...s.bring.map((b) => b.label)] })),
    ...playbooks.flatMap((p) =>
      p.steps.map((s) => ({ ...s, id: `${p.id}/${s.key}`, extra: s.where === "stalled" ? [] : [s.where.label] })),
    ),
  ];
}
