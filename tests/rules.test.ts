import { describe, expect, it } from "vitest";
import { packs, ruleMessages } from "@/lib/content";
import { evaluate } from "@/lib/engine/evaluate";
import { categoryOf, listFits } from "@/lib/engine/categories";

describe("checker rules carry who, where, which version and where from", () => {
  for (const pack of Object.values(packs)) {
    it(`${pack.id}: every rule has a version, jurisdiction, category, source and check date`, () => {
      expect(pack.version).toBeGreaterThanOrEqual(1);
      expect(pack.authority).toBeTruthy();
      for (const r of pack.rules) {
        expect(r.version).toBeGreaterThanOrEqual(1);
        expect(r.jurisdiction).toMatch(/^FR(-\w+)?$/);
        expect(r.appliesTo.length).toBeGreaterThan(0);
        expect(r.sourceUrl).toMatch(/^https:\/\/[a-z.-]+\.gouv\.fr\//);
        expect(r.sourceLabel).toBeTruthy();
        expect(r.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    });
  }

  it("a report says which rule version decided each line and who decides the file", () => {
    const pack = packs["vlsts_validation"];
    const r = evaluate(pack, { journey: "student-arrival" }, {}, "2026-12-05", ruleMessages);
    expect(r.packVersion).toBe(pack.version);
    expect(r.authority).toBe(pack.authority);
    for (const line of r.results) {
      expect(line.ruleVersion).toBeGreaterThanOrEqual(1);
      expect(line.jurisdiction).toBeTruthy();
      expect(line.appliesTo?.length).toBeGreaterThan(0);
    }
  });

  it("says when a list is written for someone else, and never drops a rule for it", () => {
    expect(categoryOf("worker")).toBe("employee");
    expect(listFits(["student"], "student-arrival")).toBe(true);
    expect(listFits(["student"], "worker")).toBe(false);
    expect(listFits(["all"], "family")).toBe(true);
    const pack = packs["student_permit_renewal_lille"];
    const asStudent = evaluate(pack, { journey: "student-arrival" }, {}, "2026-12-05", ruleMessages);
    const asWorker = evaluate(pack, { journey: "worker" }, {}, "2026-12-05", ruleMessages);
    expect(asWorker.results.map((x) => x.ruleId)).toEqual(asStudent.results.map((x) => x.ruleId));
  });
});
