/**
 * npm run facts:check
 * Fails when a step references a missing fact, when a fact lacks sourceUrl or
 * checkedOn, or when a figure appears in copy outside a {{fact:id}}.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const facts = JSON.parse(readFileSync(path.join(root, "content", "facts.json"), "utf8")) as { id: string; sourceUrl?: string; checkedOn?: string }[];
const ids = new Set(facts.map((f) => f.id));
const problems: string[] = [];
for (const f of facts) {
  if (!f.sourceUrl) problems.push(`fact ${f.id}: no sourceUrl`);
  if (!f.checkedOn) problems.push(`fact ${f.id}: no checkedOn`);
}
const strip = (s: string) => s.replace(/\{\{fact:[a-z0-9.\-]+\}\}/gi, "");
for (const file of readdirSync(path.join(root, "content", "journeys"))) {
  const j = JSON.parse(readFileSync(path.join(root, "content", "journeys", file), "utf8"));
  for (const s of j.steps) {
    for (const f of s.facts) if (!ids.has(f)) problems.push(`${s.id}: missing fact ${f}`);
    const texts: string[] = [...Object.values(s.title), ...Object.values(s.why), ...s.how.guided, ...s.how.standard, ...(s.how.expert ?? [])] as string[];
    for (const t of texts) {
      for (const m of t.matchAll(/\{\{fact:([a-z0-9.\-]+)\}\}/gi)) if (!ids.has(m[1])) problems.push(`${s.id}: token for missing fact ${m[1]}`);
      if (/\d/.test(strip(t))) problems.push(`${s.id}: figure outside a fact token: "${t}"`);
    }
  }
}
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`facts:check ok (${facts.length} facts)`);
