import { describe, expect, it } from "vitest";
import { facts, journeys } from "@/lib/content";
import { plan } from "@/lib/journey/plan";
import { changedFields, diffPlans } from "@/lib/journey/diff";
import type { Profile } from "@/lib/contracts";

const today = "2026-12-06";
const worker: Profile = {
  journey: "worker",
  nationality: "SN",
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
const run = (p: Profile) => plan(p, journeys, facts, today);

describe("recalculating the plan when the profile changes", () => {
  it("ignores display settings", () => {
    expect(changedFields(worker, { ...worker, uiMode: "guided", largeText: true, language: "fr" })).toEqual([]);
    expect(changedFields(worker, { ...worker, arrivalDate: "2026-10-01" })).toEqual(["arrivalDate"]);
  });
  it("explains a moved date, computed from the step's own rule", () => {
    const after = { ...worker, arrivalDate: "2026-10-01" };
    const d = diffPlans(run(worker), run(after));
    expect(d.added).toEqual([]);
    expect(d.removed).toEqual([]);
    expect(d.moved).toContainEqual({ id: "k01-vlsts", from: "2027-02-20", to: "2027-01-01" });
  });
  it("lists steps added and removed when the situation changes", () => {
    const d = diffPlans(run(worker), run({ ...worker, journey: "family" }));
    expect(d.removed).toContain("k01-vlsts");
    expect(d.added).toContain("f01-vlsts");
  });
  it("removes a date when the answer it depended on is cleared, and never invents one", () => {
    const d = diffPlans(run(worker), run({ ...worker, permitExpiry: undefined }));
    expect(d.moved).toContainEqual({ id: "k05-card", from: "2027-09-19", to: undefined });
  });
});
