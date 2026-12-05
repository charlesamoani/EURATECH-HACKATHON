/**
 * npm run glossary:steps
 * Writes, for each glossary term, the step ids it appears in (content/glossary.json "steps").
 * tests/glossary.test.ts fails when the stored lists are out of date.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { allSteps, glossary, playbooks } from "../src/lib/content";
import { allStepTexts, termSteps } from "../src/lib/words/glossarySteps";

const file = path.resolve(__dirname, "..", "content", "glossary.json");
const raw = JSON.parse(readFileSync(file, "utf8")) as { id: string; steps?: string[] }[];
const steps = termSteps(glossary, allStepTexts(allSteps(), playbooks));
for (const t of raw) t.steps = steps[t.id] ?? [];
writeFileSync(file, JSON.stringify(raw, null, 2) + "\n", "utf8");
const used = raw.filter((t) => t.steps!.length).length;
console.log(`glossary:steps: ${raw.length} terms, ${used} appear in at least one step`);
