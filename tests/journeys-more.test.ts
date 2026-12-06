import { describe, expect, it } from "vitest";
import { facts, journeys } from "@/lib/content";
import { plan } from "@/lib/journey/plan";
import { getFact } from "@/lib/facts";
import { categoryOf } from "@/lib/engine/categories";
import { countryName } from "@/lib/countries";
import type { JourneyId, Profile } from "@/lib/contracts";

const NEW: JourneyId[] = ["worker", "family", "founder"];
const base: Profile = {
  journey: "worker",
  nationality: "ZZ",
  euEeaCh: false,
  arrival: "arrived",
  arrivalDate: "2026-11-20",
  permitNow: "vlsts_other",
  permitExpiry: "2027-11-19",
  region: "other",
  uiMode: "standard",
  largeText: false,
  readAloud: false,
  language: "en",
  explainLanguage: "en",
};

describe("worker, family and founder journeys", () => {
  for (const id of NEW) {
    it(`${id} has steps, each citing facts that exist`, () => {
      const j = journeys[id];
      expect(j.depth).not.toBe("stub");
      expect(j.steps.length).toBeGreaterThan(3);
      for (const s of j.steps) for (const f of s.facts) expect(getFact(f), `${s.id} cites ${f}`).toBeDefined();
    });
    it(`${id}: every computed deadline is backed by an official fact with a value`, () => {
      for (const s of journeys[id].steps.filter((x) => x.due)) {
        const backing = s.facts.map((f) => getFact(f)!).filter((f) => f.confidence === "official" && f.value);
        expect(backing.length, `${s.id} has a due date without an official fact`).toBeGreaterThan(0);
      }
    });
    it(`${id}: builds a plan without a home country and without dates`, () => {
      const steps = plan({ ...base, journey: id, arrivalDate: undefined, permitExpiry: undefined, permitNow: "not_sure" }, journeys, facts, "2026-12-06");
      expect(steps.length).toBeGreaterThan(0);
      expect(steps.every((s) => s.dueDate === undefined)).toBe(true);
    });
  }
  it("puts the visa deadline three months after arrival for an employee", () => {
    const steps = plan(base, journeys, facts, "2026-12-06");
    expect(steps.find((s) => s.id === "k01-vlsts")?.dueDate).toBe("2027-02-20");
  });
  it("maps journeys to the categories rules are written for", () => {
    expect(categoryOf("founder")).toBe("entrepreneur");
    expect(categoryOf("family")).toBe("family");
  });
  it("names a skipped country plainly", () => {
    expect(countryName("ZZ", "en")).toBe("Country not given");
    expect(countryName("ZZ", "fr")).toBe("Pays non indiqué");
  });
});
