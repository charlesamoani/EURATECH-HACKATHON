import { describe, expect, it } from "vitest";
import { facts, journeys, packs } from "@/lib/content";
import { plan, nextStep, comingUp, rankOpen } from "@/lib/journey/plan";
import { addMonths } from "@/lib/journey/dates";
import { AMA_PROFILE } from "@/lib/sample";
import type { Profile } from "@/lib/contracts";

const base: Profile = { ...AMA_PROFILE, arrivalDate: "2026-11-20", permitExpiry: undefined, housing: undefined, isMeansTestedScholar: undefined };
const ids = (p: Profile, today = "2026-12-05") => plan(p, journeys, facts, today).map((s) => s.id);

describe("planner", () => {
  it("uses calendar months", () => {
    expect(addMonths("2026-11-30", 3)).toBe("2027-02-28");
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2027-03-10", -4)).toBe("2026-11-10");
    const s6 = plan(base, journeys, facts, "2026-12-05").find((s) => s.id === "s06-vlsts")!;
    expect(s6.dueDate).toBe("2027-02-20");
  });
  it("hard deadline within 21 days is hard_soon; past due is overdue", () => {
    const s6 = plan(base, journeys, facts, "2027-02-05").find((s) => s.id === "s06-vlsts")!;
    expect(s6.urgency).toBe("hard_soon");
    const late = plan(base, journeys, facts, "2027-02-21").find((s) => s.id === "s06-vlsts")!;
    expect(late.urgency).toBe("overdue");
    const s7 = plan(base, journeys, facts, "2026-11-28").find((s) => s.id === "s07-bank")!;
    expect(s7.urgency).toBe("soon");
  });
  it("hides Lille transport outside Lille and shows the generic step", () => {
    expect(ids(base)).toContain("s09-transport");
    const other = ids({ ...base, region: "other" });
    expect(other).not.toContain("s09-transport");
    expect(other).toContain("s09b-transport");
  });
  it("s10 info text for non-EU without scholarship; CAF step otherwise; no CAF pack", () => {
    expect(ids(base)).toContain("s10-housing-aid");
    expect(ids({ ...base, isMeansTestedScholar: true })).toContain("s10b-housing-aid");
    expect(ids({ ...base, euEeaCh: true, nationality: "DE" })).toContain("s10b-housing-aid");
    const all = plan({ ...base, euEeaCh: true }, journeys, facts, "2026-12-05");
    expect(all.find((s) => s.id === "s10b-housing-aid")?.packId).toBeUndefined();
    expect(Object.keys(packs).some((k) => k.includes("caf"))).toBe(false);
  });
  it("s11 OFII only on request; home insurance hidden when hosted", () => {
    expect(ids(base)).not.toContain("s11-ofii");
    expect(plan(base, journeys, facts, "2026-12-05", { requested: ["s11-ofii"] }).map((s) => s.id)).toContain("s11-ofii");
    expect(ids({ ...base, housing: "hosted" })).not.toContain("s12-home-insurance");
  });
  it("toVerify facts are attached without a figure", () => {
    const s1 = plan(base, journeys, facts, "2026-12-05").find((s) => s.id === "s01-papers")!;
    expect(s1.factsToShow[0].id).toBe("student.resources");
    expect(s1.factsToShow[0].showFigure).toBe(false);
  });
  it("renewal window from permit expiry", () => {
    const s15 = plan(AMA_PROFILE, journeys, facts, "2026-12-05").find((s) => s.id === "s15-renew")!;
    expect(s15.dueDate).toBe("2026-11-10");
    expect(s15.windowEnd).toBe("2027-01-10");
  });
  it("sorts by phase and lists unmet dependencies", () => {
    const p = plan({ ...base, arrival: "before", arrivalDate: "2027-01-10" }, journeys, facts, "2026-12-05");
    expect(p[0].phase).toBe("before_flight");
    expect(p.find((s) => s.id === "s04-enrol")!.needsFirst).toEqual(["s02-cvec"]);
    expect(nextStep(p)).toBeDefined();
  });
  it("coming up lists at most three open steps after the next one, never a done step", () => {
    const p = plan(base, journeys, facts, "2026-12-05");
    const next = nextStep(p)!;
    const soon = comingUp(p, 3);
    expect(soon.length).toBeLessThanOrEqual(3);
    expect(soon.map((s) => s.id)).not.toContain(next.id);
    expect(soon).toEqual(rankOpen(p).slice(1, 4));
    const withDone = plan(base, journeys, facts, "2026-12-05", { statuses: { [soon[0].id]: "done" } });
    expect(comingUp(withDone).map((s) => s.id)).not.toContain(soon[0].id);
  });
});
