import { describe, expect, it } from "vitest";
import { allSteps, facts } from "@/lib/content";
import { factIdsIn, resolveText, stripFactTokens, showFigure } from "@/lib/facts";

const copyStrings = () =>
  allSteps().flatMap((s) => [
    ...Object.values(s.title), ...Object.values(s.why),
    ...s.how.guided, ...s.how.standard, ...(s.how.expert ?? []),
  ].map((t) => [s.id, t] as const));

describe("facts", () => {
  it("every fact has a source and a checked date", () => {
    for (const f of facts) {
      expect(f.sourceUrl, f.id).toMatch(/^https:\/\//);
      expect(f.checkedOn, f.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
  it("no figure in step copy outside {{fact:id}}", () => {
    const bad = copyStrings().filter(([, t]) => /\d/.test(stripFactTokens(t)));
    expect(bad).toEqual([]);
  });
  it("toVerify facts never print a figure", () => {
    for (const f of facts.filter((x) => x.confidence === "toVerify")) {
      expect(showFigure(f)).toBe(false);
      expect(resolveText(`A {{fact:${f.id}}} B`)).toBe("A B");
    }
  });
  it("copy only references facts that exist and that the step lists", () => {
    for (const s of allSteps()) {
      const ids = [s.title, s.why].flatMap((c) => Object.values(c)).concat(s.how.expert ?? []).flatMap(factIdsIn);
      for (const id of ids) {
        expect(facts.find((f) => f.id === id), id).toBeDefined();
        expect(s.facts, `${s.id} uses ${id}`).toContain(id);
      }
    }
  });
  it("resolves values with units", () => {
    expect(resolveText("Tax: {{fact:vlsts.tax.student}}.")).toBe("Tax: 100 EUR.");
  });
});
