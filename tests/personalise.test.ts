import { describe, expect, it, vi } from "vitest";
import { facts, journeys } from "@/lib/content";
import { plan } from "@/lib/journey/plan";
import { pathInThreeLines, personalise, whyForStep, type WhyLine } from "@/lib/personalise";
import { checkReword, hasRedFlag, rewordLines } from "@/lib/ai/whyLines";
import { factDisplay } from "@/lib/facts";
import { AMA_PROFILE } from "@/lib/sample";
import type { Profile } from "@/lib/contracts";

const today = "2026-12-05";
const ghana: Profile = { ...AMA_PROFILE, arrivalDate: "2026-11-20", housing: "tenant", frenchLevel: "beginner" };
const senegal: Profile = { ...ghana, nationality: "SN" };
const linesFor = (p: Profile) => personalise(p, plan(p, journeys, facts, today), facts);
const factIds = facts.map((f) => f.id);
const nums = (s: string) => s.match(/\d+(?:[.,]\d+)*/g) ?? [];

describe("deterministic lines", () => {
  it("the same profile gives the same lines, in the same order", () => {
    const a = linesFor(ghana);
    const b = linesFor({ ...ghana });
    expect(a.length).toBeGreaterThan(2);
    expect(b).toEqual(a);
  });
  it("each line cites real facts, real steps and the profile fields behind it", () => {
    const p = plan(ghana, journeys, facts, today);
    const ids = new Set(p.map((s) => s.id));
    for (const l of personalise(ghana, p, facts)) {
      for (const f of l.facts) expect(factIds, `${l.id} ${f}`).toContain(f);
      for (const s of l.stepIds) expect(ids.has(s), `${l.id} ${s}`).toBe(true);
      expect(l.fields.length, l.id).toBeGreaterThan(0);
    }
  });
  it("numbers in a line only come from the figures of the facts it cites", () => {
    for (const l of [...linesFor(ghana), ...linesFor(senegal)]) {
      const allowed = l.facts.flatMap((id) => nums(factDisplay(facts.find((f) => f.id === id)!)));
      for (const n of nums(l.text)) expect(allowed, `${l.id}: ${l.text}`).toContain(n);
    }
  });
  it("covers country, permit, region, housing, French level and student status", () => {
    const fields = new Set(linesFor(ghana).flatMap((l) => l.fields));
    for (const f of ["nationality", "permitNow", "region", "housing", "frenchLevel", "journey"]) expect(fields, f).toContain(f);
  });
  it("an anglophone student gets the translation line on the translation step", () => {
    const tr = linesFor(ghana).find((l) => l.id === "country.translate")!;
    expect(tr.stepIds).toEqual(["s03t-translate"]);
    expect(tr.fields).toEqual(["nationality"]);
    expect(tr.facts).toContain("translation.sworn");
    expect(tr.text).toMatch(/Ghana/);
  });
  it("a francophone student has no translation line", () => {
    const lines = linesFor(senegal);
    expect(lines.map((l) => l.id)).not.toContain("country.translate");
    expect(lines.some((l) => /translat/i.test(l.text))).toBe(false);
  });
  it("step cards get only the lines about that step; the dashboard gets three", () => {
    const lines = linesFor(ghana);
    expect(whyForStep(lines, "s03t-translate").map((l) => l.id)).toEqual(["country.translate"]);
    expect(pathInThreeLines(lines)).toHaveLength(3);
  });
  it("writes French lines for a French-speaking user", () => {
    const fr = personalise({ ...ghana, language: "fr" }, plan(ghana, journeys, facts, today), facts);
    expect(fr.find((l) => l.id === "housing")!.text).toMatch(/assurance habitation/);
  });
});

const sample: WhyLine[] = [
  { id: "permit.visa", text: "You arrived with a student long-stay visa (VLS-TS), so confirming it online is on your path (3 months after arrival).", facts: ["vlsts.deadline"], fields: ["permitNow"], stepIds: ["s06-vlsts"] },
  { id: "housing", text: "You rent your home, so home insurance is on your path.", facts: ["tenant.insurance"], fields: ["housing"], stepIds: ["s12-home-insurance"] },
];

describe("AI layer: reword and reorder only", () => {
  it("accepts a reworded, reordered answer and keeps steps, facts and fields", () => {
    const r = checkReword(sample, { lines: [{ id: "housing", text: "You rent, so get home insurance." }, { id: "permit.visa", text: "Confirm your student visa online within 3 months after arrival." }] }, factIds);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.lines.map((l) => l.id)).toEqual(["housing", "permit.visa"]);
      expect(r.lines[1].stepIds).toEqual(["s06-vlsts"]);
      expect(r.lines[1].facts).toEqual(["vlsts.deadline"]);
    }
  });
  it("rejects a new number", () => {
    const r = checkReword(sample, { lines: [{ id: "permit.visa", text: "Confirm within 2 months." }, { id: "housing", text: "Get home insurance." }] }, factIds);
    expect(r).toMatchObject({ ok: false });
  });
  it("rejects a fact id the line did not cite", () => {
    const viaField = checkReword(sample, { lines: [{ id: "permit.visa", text: "Confirm your visa.", facts: ["rece.fee"] }, { id: "housing", text: "Get insurance." }] }, factIds);
    const inText = checkReword(sample, { lines: [{ id: "permit.visa", text: "Confirm your visa, see rece.fee." }, { id: "housing", text: "Get insurance." }] }, factIds);
    const token = checkReword(sample, { lines: [{ id: "permit.visa", text: "Pay {{fact:rece.fee}}." }, { id: "housing", text: "Get insurance." }] }, factIds);
    for (const r of [viaField, inText, token]) expect(r.ok).toBe(false);
  });
  it("rejects added, dropped, repeated or unknown lines, and broken JSON", () => {
    const extra = { lines: [...sample.map(({ id, text }) => ({ id, text })), { id: "new", text: "Also open a bank account." }] };
    expect(checkReword(sample, extra, factIds).ok).toBe(false);
    expect(checkReword(sample, { lines: [{ id: "housing", text: "x" }] }, factIds).ok).toBe(false);
    expect(checkReword(sample, { lines: [{ id: "housing", text: "a" }, { id: "housing", text: "b" }] }, factIds).ok).toBe(false);
    expect(checkReword(sample, { lines: [{ id: "housing", text: "a" }, { id: "bank", text: "b" }] }, factIds).ok).toBe(false);
    expect(checkReword(sample, "not json", factIds).ok).toBe(false);
  });
  it("rejects banned words", () => {
    const r = checkReword(sample, { lines: [{ id: "housing", text: "Your file is compliant." }, { id: "permit.visa", text: "Confirm your visa." }] }, factIds);
    expect(r.ok).toBe(false);
  });

  const ok = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));

  it("falls back to the rules when the model answer does not check out", async () => {
    const f = ok({ lines: [{ id: "permit.visa", text: "Pay 300 EUR now." }, { id: "housing", text: "Get insurance." }] });
    const r = await rewordLines(sample, { language: "en", redFlag: false, aiAvailable: true, knownFactIds: factIds, fetchImpl: f });
    expect(f).toHaveBeenCalledOnce();
    expect(r).toEqual({ lines: sample, source: "rules", reason: "invalid" });
  });
  it("uses a checked answer", async () => {
    const f = ok({ lines: [{ id: "housing", text: "You rent, so get home insurance." }, { id: "permit.visa", text: "Confirm your visa online (3 months after arrival)." }] });
    const r = await rewordLines(sample, { language: "en", redFlag: false, aiAvailable: true, knownFactIds: factIds, fetchImpl: f });
    expect(r.source).toBe("ai");
    expect(r.lines.map((l) => l.id)).toEqual(["housing", "permit.visa"]);
  });
  it("without an API key it uses the rules silently, marked 'off' for the notice", async () => {
    const skipped = vi.fn();
    expect(await rewordLines(sample, { language: "en", redFlag: false, aiAvailable: false, knownFactIds: factIds, fetchImpl: skipped })).toEqual({ lines: sample, source: "rules", reason: "off" });
    expect(skipped).not.toHaveBeenCalled();
    const notConfigured = ok({ error: { code: "NOT_CONFIGURED", message: "off" } }, 503);
    expect(await rewordLines(sample, { language: "en", redFlag: false, aiAvailable: true, knownFactIds: factIds, fetchImpl: notConfigured })).toMatchObject({ source: "rules", reason: "off" });
  });
});

describe("red flags never reach the AI", () => {
  it("a saved red-flag letter is detected", () => {
    expect(hasRedFlag({ letterSteps: [{ result: { stop: true, redFlags: ["OQTF"] } }] })).toBe(true);
    expect(hasRedFlag({ letterSteps: [{ result: { stop: false, redFlags: [] } }] })).toBe(false);
    expect(hasRedFlag({ issues: [{ kind: "other", note: "I received an OQTF" }] })).toBe(true);
    expect(hasRedFlag({ issues: [{ kind: "no_reply", note: "No answer from CAF" }] })).toBe(false);
  });
  it("a profile with a red-flag letter gets the rules and no request is made", async () => {
    const state = { letterSteps: [{ result: { stop: true, redFlags: ["obligation de quitter le territoire"] } }], issues: [] };
    const f = vi.fn();
    const lines = pathInThreeLines(linesFor(ghana));
    const r = await rewordLines(lines, { language: "en", redFlag: hasRedFlag(state), aiAvailable: true, knownFactIds: factIds, fetchImpl: f });
    expect(f).not.toHaveBeenCalled();
    expect(r).toEqual({ lines, source: "rules", reason: "red_flag" });
  });
});
