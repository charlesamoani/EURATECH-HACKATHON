import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { CountryPack, FactsFile, GlossaryFile, Journey, Pack, RuleMessages } from "@/lib/contracts";
import { allSteps, facts, glossary, packs, ruleMessages } from "@/lib/content";

const c = (...p: string[]) => path.resolve(__dirname, "..", "content", ...p);
const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));

describe("content validates against Zod", () => {
  it("facts, glossary, messages", () => {
    expect(FactsFile.safeParse(read(c("facts.json"))).success).toBe(true);
    expect(GlossaryFile.safeParse(read(c("glossary.json"))).success).toBe(true);
    expect(RuleMessages.safeParse(read(c("messages", "en.json"))).success).toBe(true);
  });
  it("journeys, packs, equivalents", () => {
    for (const f of readdirSync(c("journeys"))) expect(Journey.safeParse(read(c("journeys", f))).success, f).toBe(true);
    for (const f of readdirSync(c("packs"))) expect(Pack.safeParse(read(c("packs", f))).success, f).toBe(true);
    for (const f of readdirSync(c("equivalents"))) expect(CountryPack.safeParse(read(c("equivalents", f))).success, f).toBe(true);
  });
  it("references resolve: facts, words, packs, dependsOn, messages", () => {
    const factIds = new Set(facts.map((f) => f.id));
    const termIds = new Set(glossary.map((t) => t.id));
    const stepIds = new Set(allSteps().map((s) => s.id));
    for (const s of allSteps()) {
      for (const f of s.facts) expect(factIds.has(f), `${s.id} -> ${f}`).toBe(true);
      for (const w of s.words) expect(termIds.has(w), `${s.id} -> ${w}`).toBe(true);
      if (s.packId) expect(packs[s.packId], `${s.id} -> ${s.packId}`).toBeDefined();
      for (const d of s.dependsOn ?? []) expect(stepIds.has(d), `${s.id} -> ${d}`).toBe(true);
    }
    for (const p of Object.values(packs)) {
      const slots = new Set(p.slots.map((x) => x.id));
      for (const r of p.rules) {
        expect(slots.has(r.slot), `${p.id}:${r.id}`).toBe(true);
        if (r.compareSlot) expect(slots.has(r.compareSlot)).toBe(true);
        expect(ruleMessages[r.messageKey], r.messageKey).toBeDefined();
      }
    }
  });
});
