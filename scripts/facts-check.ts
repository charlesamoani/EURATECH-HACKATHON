/**
 * npm run facts:check
 * Fails when:
 * - a fact lacks an https sourceUrl, checkedOn, checkedBy or a known confidence;
 * - a toVerify fact's statement carries a figure (it is shown without a source chip);
 * - a step or recovery step references a missing fact;
 * - step copy uses a {{fact:id}} token that the step does not list in its facts;
 * - a figure appears in step copy outside a {{fact:id}} token.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

type FactRow = { id: string; statement?: string; sourceUrl?: string; checkedOn?: string; checkedBy?: string; confidence?: string };
type Copy = Record<string, string>;
type StepLike = { id?: string; key?: string; title: Copy; why: Copy; how: { guided: string[]; standard: string[]; expert?: string[] }; facts: string[] };

const root = path.resolve(__dirname, "..");
const read = (...p: string[]) => JSON.parse(readFileSync(path.join(root, ...p), "utf8"));
const facts = read("content", "facts.json") as FactRow[];
const ids = new Set(facts.map((f) => f.id));
const CONFIDENCE = new Set(["official", "secondary", "toVerify"]);
const TOKEN = /\{\{fact:([a-z0-9.\-]+)\}\}/gi;
const problems: string[] = [];

for (const f of facts) {
  if (!f.sourceUrl) problems.push(`fact ${f.id}: no sourceUrl`);
  else if (!/^https:\/\//.test(f.sourceUrl)) problems.push(`fact ${f.id}: sourceUrl is not https`);
  if (!f.checkedOn) problems.push(`fact ${f.id}: no checkedOn`);
  if (!f.checkedBy?.trim()) problems.push(`fact ${f.id}: no checkedBy`);
  if (!f.confidence || !CONFIDENCE.has(f.confidence)) problems.push(`fact ${f.id}: confidence must be official, secondary or toVerify`);
  if (f.confidence === "toVerify" && /\d/.test(f.statement ?? "")) problems.push(`fact ${f.id}: toVerify statement carries a figure`);
}
if (ids.size !== facts.length) problems.push("facts.json has duplicate ids");

function checkStep(label: string, s: StepLike) {
  const listed = new Set(s.facts);
  for (const f of s.facts) if (!ids.has(f)) problems.push(`${label}: missing fact ${f}`);
  const texts = [...Object.values(s.title), ...Object.values(s.why), ...s.how.guided, ...s.how.standard, ...(s.how.expert ?? [])];
  for (const t of texts) {
    for (const m of t.matchAll(TOKEN)) {
      if (!ids.has(m[1])) problems.push(`${label}: token for missing fact ${m[1]}`);
      else if (!listed.has(m[1])) problems.push(`${label}: uses {{fact:${m[1]}}} but does not list it in facts`);
    }
    if (/\d/.test(t.replace(TOKEN, ""))) problems.push(`${label}: figure outside a fact token: "${t}"`);
  }
}

for (const file of readdirSync(path.join(root, "content", "journeys"))) {
  const j = read("content", "journeys", file) as { steps: StepLike[] };
  for (const s of j.steps) checkStep(s.id!, s);
}
const { playbooks } = read("content", "playbooks.json") as { playbooks: { id: string; steps: StepLike[] }[] };
for (const p of playbooks) for (const s of p.steps) checkStep(`${p.id}/${s.key}`, s);

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`facts:check ok (${facts.length} facts)`);
