import { describe, expect, it } from "vitest";
import { facts, journeys } from "@/lib/content";
import { plan } from "@/lib/journey/plan";
import { civilDocsConfidence, civilDocsInFrench, countryDocs, translationHidden, TRANSLATE_STEP_ID } from "@/lib/countryDocs";
import { insights } from "@/lib/insights";
import { AMA_PROFILE } from "@/lib/sample";
import { translate } from "@/i18n";
import type { Profile } from "@/lib/contracts";

const today = "2026-12-05";
const base: Profile = { ...AMA_PROFILE, arrivalDate: "2026-11-20" };
const senegal: Profile = { ...base, nationality: "SN" };
const ghana: Profile = { ...base, nationality: "GH" };
const ids = (p: Profile) => plan(p, journeys, facts, today).map((s) => s.id);
const journey = journeys["student-arrival"];

describe("francophone profile (Senegal)", () => {
  it("certificates usually come in French", () => {
    expect(civilDocsInFrench("SN")).toBe(true);
    expect(civilDocsInFrench("CI")).toBe(true);
  });
  it("has no sworn translation step, and Ameli does not wait for one", () => {
    const steps = plan(senegal, journeys, facts, today);
    expect(steps.map((s) => s.id)).not.toContain(TRANSLATE_STEP_ID);
    expect(steps.find((s) => s.id === "s08-ameli")!.needsFirst).not.toContain(TRANSLATE_STEP_ID);
  });
  it("explains on the path why the step is hidden, flagged as still to check", () => {
    expect(translationHidden(senegal, journey)).toEqual({ country: "SN", confidence: "toVerify" });
    const line = translate("en", "path.hidden.translate", { country: "Senegal", cta: translate("en", "report.cta") });
    expect(line).toMatch(/Senegal/);
    expect(line).toMatch(/Something went wrong\?/);
    expect(line).not.toMatch(/\{/);
  });
  it("gets the 'no translation step' insight, not the 'book a translator' one", () => {
    const steps = plan(senegal, journeys, facts, today);
    const got = insights(steps, senegal, { hasWordsPack: true }).map((i) => i.id);
    expect(got).toContain("french-docs");
    expect(got).not.toContain("translate");
  });
});

describe("anglophone profile (Ghana)", () => {
  it("certificates are not in French", () => {
    expect(civilDocsInFrench("GH")).toBe(false);
  });
  it("keeps the sworn translation step before Ameli", () => {
    const steps = plan(ghana, journeys, facts, today);
    expect(steps.map((s) => s.id)).toContain(TRANSLATE_STEP_ID);
    expect(steps.find((s) => s.id === "s08-ameli")!.needsFirst).toContain(TRANSLATE_STEP_ID);
  });
  it("shows no 'why this is hidden' line", () => {
    expect(translationHidden(ghana, journey)).toBeNull();
  });
});

describe("when the language is not settled", () => {
  it("Cameroon depends on the region, so the step stays and is marked to check", () => {
    expect(civilDocsInFrench("CM")).toBeUndefined();
    expect(civilDocsConfidence("CM")).toBe("toVerify");
    expect(ids({ ...base, nationality: "CM" })).toContain(TRANSLATE_STEP_ID);
    expect(translationHidden({ ...base, nationality: "CM" }, journey)).toBeNull();
  });
  it("a country missing from the list keeps the step", () => {
    expect(ids({ ...base, nationality: "XX" })).toContain(TRANSLATE_STEP_ID);
  });
  it("no country rule is raised above 'to check' without a reviewed source", () => {
    expect(countryDocs.confidence).toBe("toVerify");
    for (const code of Object.keys(countryDocs.countries)) expect(civilDocsConfidence(code), code).toBe("toVerify");
  });
});
