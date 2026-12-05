import { describe, expect, it } from "vitest";
import { allSteps } from "@/lib/content";
import { resolveText } from "@/lib/facts";

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const sentences = (s: string) => s.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);

describe("guided copy", () => {
  const steps = allSteps();
  it("every step has guided and standard copy", () => {
    for (const s of steps) {
      expect(s.title.guided, s.id).toBeTruthy();
      expect(s.title.standard, s.id).toBeTruthy();
      expect(s.why.guided, s.id).toBeTruthy();
      expect(s.why.standard, s.id).toBeTruthy();
      expect(s.how.guided.length, s.id).toBeGreaterThan(0);
      expect(s.how.guided.length, s.id).toBeLessThanOrEqual(3);
    }
  });
  it.each(steps.map((s) => [s.id, s]))("%s: guided title <= 8 words, title+why <= 40 words, average sentence <= 12 words", (_, s) => {
    const title = resolveText(s.title.guided);
    const why = resolveText(s.why.guided);
    expect(words(title)).toBeLessThanOrEqual(8);
    expect(words(title) + words(why)).toBeLessThanOrEqual(40);
    const all = [...sentences(why), ...s.how.guided];
    const avg = all.reduce((n, x) => n + words(x), 0) / all.length;
    expect(avg).toBeLessThanOrEqual(12);
  });
});
