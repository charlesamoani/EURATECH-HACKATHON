import { describe, expect, it } from "vitest";
import { workPlanner } from "@/lib/journey/workPlanner";
import { facts } from "@/lib/content";

const today = "2026-12-05";
describe("student-to-work planner", () => {
  it("may qualify", () => {
    const r = workPlanner({ diplomaLevel: "master_equiv", diplomaDate: "2026-09-30", permitExpiry: "2027-03-10", nationality: "GH", today }, facts);
    expect(r.outcome).toBe("may_qualify");
    expect(r.dates.map((d) => d.date)).toEqual(["2027-09-30", "2027-03-10"]);
    expect(r.advice).toMatch(/before your student permit ends/);
  });
  it("not yet without a diploma date", () => {
    expect(workPlanner({ diplomaLevel: "master_equiv", nationality: "GH", today, permitExpiry: "2027-03-10" }, facts).outcome).toBe("not_yet");
  });
  it("talk to a person: Algeria, bilateral list, expired permit, unusual diploma", () => {
    const ok = { diplomaLevel: "master_equiv" as const, diplomaDate: "2026-09-30", permitExpiry: "2027-03-10", today };
    expect(workPlanner({ ...ok, nationality: "DZ" }, facts).outcome).toBe("talk_to_a_person");
    expect(workPlanner({ ...ok, nationality: "TN" }, facts).outcome).toBe("talk_to_a_person");
    expect(workPlanner({ ...ok, nationality: "GH", permitExpiry: "2026-11-01" }, facts).outcome).toBe("talk_to_a_person");
    expect(workPlanner({ ...ok, nationality: "GH", diplomaLevel: "other" }, facts).outcome).toBe("talk_to_a_person");
  });
  it("never states a probability", () => {
    const r = workPlanner({ diplomaLevel: "licence_pro", diplomaDate: "2026-06-30", permitExpiry: "2027-03-10", nationality: "GH", today }, facts);
    expect(JSON.stringify(r)).not.toMatch(/%|chance|likely|probab/i);
  });
});
