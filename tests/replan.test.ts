import { describe, expect, it } from "vitest";
import { facts, journeys, playbooks } from "@/lib/content";
import { plan, nextStep } from "@/lib/journey/plan";
import { civilDocsInFrench, countryDocs } from "@/lib/countryDocs";
import { readSituation } from "@/lib/situation";
import { replan, recoveryId } from "@/lib/replan";
import { insights } from "@/lib/insights";
import { AMA_PROFILE, AMA_STATUSES } from "@/lib/sample";
import type { Issue, Profile, StepStatus } from "@/lib/contracts";

const today = "2026-12-05";
const ghana: Profile = { ...AMA_PROFILE, arrivalDate: "2026-11-20" };
const algeria: Profile = { ...ghana, nationality: "DZ" };
const issue = (p: Partial<Issue> = {}): Issue => ({ id: "t1", stepId: "s08-ameli", kind: "doc_rejected", doc: "birth_certificate", reason: "not_translated", createdOn: today, source: "local", ...p });
const run = (profile: Profile, issues: Issue[], statuses: Record<string, StepStatus> = {}) =>
  replan({ steps: plan(profile, journeys, facts, today, { statuses }), issues, playbooks, profile, facts, statuses });

describe("country document rules", () => {
  it("knows which certificates come in French", () => {
    expect(civilDocsInFrench("DZ")).toBe(true);
    expect(civilDocsInFrench("ma")).toBe(true);
    expect(civilDocsInFrench("GH")).toBe(false);
    expect(civilDocsInFrench("CM")).toBeUndefined();
    expect(civilDocsInFrench("XX")).toBeUndefined();
  });
  it("is marked to check, so it never shows as settled", () => {
    expect(countryDocs.confidence).toBe("toVerify");
  });
  it("adds the sworn translation for Ghana, not for Algeria", () => {
    const gh = plan(ghana, journeys, facts, today);
    const dz = plan(algeria, journeys, facts, today);
    expect(gh.map((s) => s.id)).toContain("s03t-translate");
    expect(dz.map((s) => s.id)).not.toContain("s03t-translate");
    expect(gh.find((s) => s.id === "s08-ameli")!.needsFirst).toContain("s03t-translate");
    expect(dz.find((s) => s.id === "s08-ameli")!.needsFirst).not.toContain("s03t-translate");
  });
});

describe("local situation reader", () => {
  it("reads the stuck service, not the document that caused it", () => {
    const r = readSituation("My Ameli was stalled because my birth cert was rejected, it must be translated");
    expect(r).toMatchObject({ stepId: "s08-ameli", kind: "doc_rejected", doc: "birth_certificate", reason: "not_translated", legalDecision: false });
  });
  it("reads French", () => {
    const r = readSituation("Mon dossier Ameli est bloqué : acte de naissance refusé, il manque la filiation");
    expect(r).toMatchObject({ stepId: "s08-ameli", kind: "doc_rejected", doc: "birth_certificate", reason: "missing_parents" });
  });
  it("reads no reply and missed appointments", () => {
    expect(readSituation("No reply from the CAF for weeks").kind).toBe("no_reply");
    expect(readSituation("I missed my appointment at the prefecture").kind).toBe("appointment_missed");
  });
  it("flags a decision about the right to stay", () => {
    expect(readSituation("I received an OQTF after my renewal").legalDecision).toBe(true);
  });
  it("only picks a step that is in the plan", () => {
    expect(readSituation("Ameli rejected my birth certificate", ["s07-bank"]).stepId).toBeNull();
  });
});

describe("rerouting", () => {
  it("Algeria: ask for the French version, then resend; Ameli is paused", () => {
    const steps = run(algeria, [issue()]);
    const detour = steps.filter((s) => s.origin === "recovery").map((s) => s.id);
    expect(detour).toEqual([recoveryId("t1", "french-version"), recoveryId("t1", "resend")]);
    const ameli = steps.find((s) => s.id === "s08-ameli")!;
    expect(ameli.pausedBy).toBe("t1");
    expect(ameli.needsFirst).toContain(recoveryId("t1", "resend"));
    // Detour sits right before the step it unblocks.
    const i = steps.findIndex((s) => s.id === "s08-ameli");
    expect(steps[i - 1].id).toBe(recoveryId("t1", "resend"));
  });
  it("Ghana: a sworn translation instead", () => {
    const keys = run(ghana, [issue()]).filter((s) => s.origin === "recovery").map((s) => s.id);
    expect(keys).toEqual([recoveryId("t1", "translate"), recoveryId("t1", "resend")]);
  });
  it("unknown reason starts with finding the reason", () => {
    const keys = run(ghana, [issue({ reason: "unknown" })]).filter((s) => s.origin === "recovery").map((s) => s.id);
    expect(keys[0]).toBe(recoveryId("t1", "reason"));
  });
  it("adds no figure and no date of its own", () => {
    for (const s of run(ghana, [issue()]).filter((x) => x.origin === "recovery")) {
      expect(s.dueDate).toBeUndefined();
      expect(s.factsToShow.every((f) => f.confidence !== "toVerify" || !f.showFigure)).toBe(true);
    }
  });
  it("the ready detour step comes next, and Ameli unpauses once the detour is done", () => {
    // The sample person: Ameli due now, other steps done.
    const ama: Profile = { ...AMA_PROFILE, nationality: "DZ" };
    const steps = run(ama, [issue()], { ...AMA_STATUSES, "s08-ameli": "in_progress" });
    const ameli = steps.find((s) => s.id === "s08-ameli")!;
    const next = nextStep(steps)!;
    expect(next.origin === "recovery" || next.urgency !== ameli.urgency).toBe(true);
    expect(next.id).not.toBe("s08-ameli");
    const done = { [recoveryId("t1", "french-version")]: "done", [recoveryId("t1", "resend")]: "done" } as Record<string, StepStatus>;
    const after = run(algeria, [issue()], done);
    expect(after.find((s) => s.id === "s08-ameli")!.pausedBy).toBeUndefined();
  });
  it("ignores an issue on a step that is done", () => {
    const steps = run(algeria, [issue()], { "s08-ameli": "done" });
    expect(steps.some((s) => s.origin === "recovery")).toBe(false);
  });
});

describe("recommendations", () => {
  it("explains why the translation is not on an Algerian path", () => {
    const list = insights(plan(algeria, journeys, facts, today), algeria, { hasWordsPack: false });
    expect(list.map((i) => i.id)).toContain("french-docs");
  });
  it("points at the paused step's first detour", () => {
    const list = insights(run(algeria, [issue()]), algeria, { hasWordsPack: false });
    const p = list.find((i) => i.id === "paused-s08-ameli")!;
    expect(p.href).toBe(`/app/step/${recoveryId("t1", "french-version")}`);
  });
});
