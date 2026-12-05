import { describe, expect, it } from "vitest";
import expected from "@content/fixtures/demo.expected.json";
import { packs, ruleMessages } from "@/lib/content";
import { evaluate } from "@/lib/engine/evaluate";
import { samplesFor } from "@/lib/engine/cache";
import { AMA_PROFILE } from "@/lib/sample";
import type { Extraction } from "@/lib/contracts";

function run(set: "first" | "fixed") {
  const ex: Record<string, Extraction> = {};
  for (const s of samplesFor(expected.packId, set)) if (s.extraction) ex[s.slot] = s.extraction;
  return evaluate(packs[expected.packId], AMA_PROFILE, ex, expected.today, ruleMessages);
}

describe("demo fixture (Seed E)", () => {
  it("first attempt gives R6, R5b, R11 RED, R10 AMBER, R5a GREY", () => {
    const r = run("first");
    const got = Object.fromEntries(r.results.map((x) => [x.ruleId, x.verdict]));
    expect(got).toEqual(expected.first.verdicts);
    expect(r.noBlockingIssues).toBe(false);
  });
  it("corrected files give GREEN with one item to review", () => {
    const r = run("fixed");
    const got = Object.fromEntries(r.results.map((x) => [x.ruleId, x.verdict]));
    expect(got).toEqual(expected.fixed.verdicts);
    expect(r.noBlockingIssues).toBe(true);
    expect(r.reviewCount).toBe(1);
  });
  it("the VLS-TS pack passes on Ama's sample visa", () => {
    const ex: Record<string, Extraction> = {};
    for (const s of samplesFor("vlsts_validation", "first")) if (s.extraction) ex[s.slot] = s.extraction;
    const r = evaluate(packs.vlsts_validation, AMA_PROFILE, ex, "2026-12-05", ruleMessages);
    expect(r.counts.RED + r.counts.GREY).toBe(0);
  });
});
