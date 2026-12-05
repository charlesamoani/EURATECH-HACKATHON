import { describe, expect, it } from "vitest";
import { facts, journeys, playbooks } from "@/lib/content";
import { factDisplay, factIdsIn, getFact, resolveText, showFigure } from "@/lib/facts";

const LEGIFRANCE = /^https:\/\/www\.legifrance\.gouv\.fr\/codes\/article_lc\/LEGIARTI\d+$/;
const fact = (id: string) => {
  const f = getFact(id);
  expect(f, id).toBeDefined();
  return f!;
};

describe("every fact", () => {
  it("has an https source, checkedOn, checkedBy and a confidence", () => {
    for (const f of facts) {
      expect(f.sourceUrl, f.id).toMatch(/^https:\/\//);
      expect(f.checkedOn, f.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(f.checkedBy.trim(), f.id).not.toBe("");
      expect(["official", "secondary", "toVerify"], f.id).toContain(f.confidence);
    }
  });
  it("a toVerify fact prints no figure, not even in its statement", () => {
    for (const f of facts.filter((x) => x.confidence === "toVerify")) {
      expect(showFigure(f), f.id).toBe(false);
      expect(factDisplay(f), f.id).toBe("");
      expect(f.statement, f.id).not.toMatch(/\d/);
    }
  });
});

describe("step copy cites facts only through tokens it lists", () => {
  const steps = [
    ...Object.values(journeys).flatMap((j) => j.steps.map((s) => ({ label: s.id, s }))),
    ...playbooks.flatMap((p) => p.steps.map((s) => ({ label: `${p.id}/${s.key}`, s }))),
  ];
  it("every token is listed in the step's facts", () => {
    for (const { label, s } of steps) {
      const texts = [...Object.values(s.title), ...Object.values(s.why), ...s.how.guided, ...s.how.standard, ...("expert" in s.how ? (s.how.expert ?? []) : [])].filter(Boolean) as string[];
      for (const id of texts.flatMap(factIdsIn)) expect(s.facts, `${label} uses ${id}`).toContain(id);
    }
  });
});

describe("CESEDA facts read on Légifrance", () => {
  it("rece.fee is the reduced first-issue tax from L. 436-1, not the old amount", () => {
    const f = fact("rece.fee");
    expect(f.value).toBe("100 EUR");
    expect(f.sourceUrl).toMatch(LEGIFRANCE);
    expect(f.sourceLabel).toMatch(/L\. 436-1/);
    expect(f.confidence).toBe("official");
    expect(f.checkedOn).toBe("2026-12-05");
    expect(f.value).not.toMatch(/150/);
  });
  it("L. 436-1 fee amounts", () => {
    expect(fact("fee.permit.first").value).toBe("300 EUR");
    expect(fact("fee.permit.first-reduced").value).toBe("100 EUR");
    expect(fact("fee.permit.renewal").value).toBe("200 EUR");
    expect(fact("fee.permit.renewal-reduced").value).toBe("50 EUR");
  });
  it("student work cites L. 422-1 at 60 percent; the hour figure stays toVerify", () => {
    const w = fact("work.during-studies");
    expect(w.value).toBe("60% of annual working time");
    expect(w.sourceLabel).toMatch(/L\. 422-1/);
    expect(w.confidence).toBe("official");
    expect(fact("work.during-studies.hours").confidence).toBe("toVerify");
    const step = journeys["student-arrival"].steps.find((s) => s.id === "s16-work-rules")!;
    expect(resolveText(step.why.standard)).toMatch(/60% of annual working time/);
    expect(step.facts).toEqual(expect.arrayContaining(["work.during-studies", "work.during-studies.hours"]));
  });
  it("rece.work and permit.multiyear are backed by the articles", () => {
    expect(fact("rece.work").sourceLabel).toMatch(/L\. 422-8.*L\. 422-11/);
    expect(fact("rece.work").note).toMatch(/L\. 422-12/);
    expect(fact("rece.work").note).toMatch(/L\. 422-13/);
    expect(fact("permit.multiyear").sourceLabel).toMatch(/L\. 411-4, 8°/);
    for (const id of ["rece.work", "permit.multiyear"]) expect(fact(id).sourceUrl, id).toMatch(LEGIFRANCE);
  });
  it("has a fact for each article asked for", () => {
    const want: Record<string, RegExp> = {
      "cir.student-exempt": /L\. 413-5/,
      "renewal.limit": /L\. 433-1-1/,
      "renewal.expired-card": /L\. 433-3/,
      "receipt.work": /L\. 431-3/,
      "status.change": /L\. 433-6/,
      "visa.first-card": /L\. 412-1/,
      "integration.info-abroad": /L\. 413-1/,
    };
    for (const [id, re] of Object.entries(want)) {
      const f = fact(id);
      expect(f.sourceLabel, id).toMatch(re);
      expect(f.sourceUrl, id).toMatch(LEGIFRANCE);
    }
  });
});
