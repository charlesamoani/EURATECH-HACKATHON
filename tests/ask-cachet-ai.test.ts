import { describe, expect, it } from "vitest";
import { facts, glossary, journeys } from "@/lib/content";
import { listingById } from "@/lib/services/data";
import { matchTopics, topics } from "@/lib/assistant/topics";
import { PlanSummary, personalSnippets, summarisePlan, type PlanSummary as PS } from "@/lib/assistant/context";
import { retrieve } from "@/lib/assistant/retrieve";
import { AssistantIn, checkAnswer } from "@/lib/assistant/answer";
import { actionsFor } from "@/lib/assistant/actions";

describe("everyday topics", () => {
  it("point only at glossary terms, facts and listings that exist, and carry no figure", () => {
    expect(topics.length).toBeGreaterThanOrEqual(12);
    for (const t of topics) {
      for (const id of t.terms) expect(glossary.some((g) => g.id === id), `${t.id} term ${id}`).toBe(true);
      for (const id of t.facts) expect(facts.some((f) => f.id === id), `${t.id} fact ${id}`).toBe(true);
      for (const id of t.services) expect(listingById(id), `${t.id} listing ${id}`).toBeTruthy();
      expect(t.text.en).not.toMatch(/\d/);
      expect(t.text.fr).not.toMatch(/\d/);
      if (t.sourceUrl) expect(t.checkedOn).toBeTruthy();
    }
  });

  it("recognise everyday questions in English and French", () => {
    expect(matchTopics("What should I do about health insurance?")[0].id).toBe("health-cover");
    expect(matchTopics("How do I find a doctor?")[0].id).toBe("doctor");
    expect(matchTopics("Comment ouvrir un compte bancaire ?")[0].id).toBe("bank");
    expect(matchTopics("What are the emergency numbers?")[0].id).toBe("emergency");
    expect(matchTopics("What is the difference between a visa and a residence permit?")[0].id).toBe("visa-vs-permit");
    expect(matchTopics("Tell me a joke")).toEqual([]);
  });

  it("give emergency numbers only through sourced facts", () => {
    const s = retrieve("What are the emergency numbers?");
    const ids = s.map((x) => x.id);
    expect(ids).toContain("topic:emergency");
    for (const f of ["emergency.samu", "emergency.fire", "emergency.police", "emergency.eu", "emergency.deaf"]) expect(ids).toContain(`fact:${f}`);
    expect(s.find((x) => x.id === "fact:emergency.samu")!.text).toContain("15");
    expect(s.find((x) => x.id === "topic:emergency")!.text).not.toMatch(/\d/);
  });
});

const student = journeys["student-arrival"].steps;
const summaryWith = (over: Partial<PS> = {}): PS => ({
  steps: student.filter((s) => !s.infoOnly).map((s, i) => ({ id: s.id, status: i === 0 ? "done" : i === 1 ? "blocked" : "todo", ...(i === 2 ? { due: "2027-01-15" } : {}) })),
  checks: [],
  ...over,
});

describe("personal context", () => {
  it("is empty without a plan, so a person who switched it off gets general answers", () => {
    expect(personalSnippets("what should I do next?", undefined, [])).toEqual([]);
    const general = retrieve("What should I do about health insurance?", { locale: "en" });
    expect(general.some((s) => s.kind === "mine")).toBe(false);
  });

  it("says where the person is on a matched step of their own plan", () => {
    const plain = retrieve("What should I do about health insurance?", { journey: "student-arrival" });
    const sum = summaryWith();
    const inPlan = plain.filter((s) => s.kind === "step" && sum.steps.some((p) => p.id === s.ref)).map((s) => s.ref);
    expect(inPlan.length).toBeGreaterThan(0);
    const mine = retrieve("What should I do about health insurance?", { journey: "student-arrival", plan: sum }).filter((s) => s.kind === "mine");
    expect(mine.map((s) => s.id)).toContain(`me:step:${inPlan[0]}`);
    // A matched step from another journey is not in the plan, so it says nothing about the person.
    const other = plain.filter((s) => s.kind === "step" && !inPlan.includes(s.ref)).map((s) => `me:step:${s.ref}`);
    for (const id of other) expect(mine.map((s) => s.id)).not.toContain(id);
    expect(mine[0].text).toMatch(/^In your plan, ".+" is /);
  });

  it("keeps to the person's own journey and does not pull in another journey's steps or loose facts", () => {
    const s = retrieve("What should I do about health insurance?", { journey: "worker", plan: summaryWith() });
    const own = new Set(journeys.worker.steps.map((x) => x.id));
    for (const x of s.filter((x) => x.kind === "step")) expect(own.has(x.ref), x.ref).toBe(true);
    expect(s.some((x) => x.id.startsWith("fact:rece"))).toBe(false);
    // "what should I do about X" is a question about X, not about the whole plan.
    expect(s.some((x) => x.id === "me:next")).toBe(false);
  });

  it("lists the next open steps with their dates when asked, and progress when asked", () => {
    const sum = summaryWith();
    const next = personalSnippets("What should I do next?", sum, []).find((s) => s.id === "me:next")!;
    expect(next.text).toContain("2027-01-15");
    expect(next.text).not.toContain(`"${student[0].title.standard}"`); // done steps are not "next"
    const prog = personalSnippets("How is my progress?", sum, []).find((s) => s.id === "me:progress")!;
    expect(prog.text).toMatch(/You have completed 1 of \d+ steps\. Blocked: /);
  });

  it("reports the last document check as items to review, never as a decision", () => {
    const sum = summaryWith({ checks: [{ packId: "student_permit_renewal_lille", review: 2, on: "2026-12-01" }] });
    const c = personalSnippets("Are my documents ready?", sum, []).find((s) => s.id === "me:check")!;
    expect(c.text).toContain("found 2 items to review");
    expect(c.text).toContain("the office decides");
  });

  it("ignores step ids that are not in the registry and refuses an oversized plan", () => {
    const odd: PS = { steps: [{ id: "made-up-step", status: "todo" }], checks: [] };
    expect(personalSnippets("what next?", odd, ["made-up-step"])).toEqual([]);
    expect(PlanSummary.safeParse({ steps: Array.from({ length: 61 }, (_, i) => ({ id: `s${i}`, status: "todo" })), checks: [] }).success).toBe(false);
  });

  it("summarises the plan without info-only steps and with the newest check first", () => {
    const s = summarisePlan(
      [
        { id: "a", status: "todo", dueDate: "2027-01-01", infoOnly: false },
        { id: "b", status: "done", infoOnly: true },
      ],
      { p1: { packId: "p1", reviewCount: 1, createdOn: "2026-11-01" }, p2: { packId: "p2", reviewCount: 0, createdOn: "2026-12-01" } },
    );
    expect(s.steps).toEqual([{ id: "a", status: "todo", due: "2027-01-01" }]);
    expect(s.checks[0].packId).toBe("p2");
  });
});

describe("AI answers with personal context", () => {
  const snippets = [
    { id: "me:next", text: 'Your next open steps: "Register with the CPAM" is not started, with a date of 2027-01-15.' },
    { id: "topic:health-cover", text: "Health cover: two layers." },
  ];

  it("may repeat a date from the person's plan when it cites it", () => {
    const r = checkAnswer({ answer: "Your next step is to register with the CPAM, by 15 January 2027.", cites: ["me:next"], followUps: [] }, snippets);
    expect(r.ok).toBe(true);
  });

  it("refuses an answer that guesses the person's status", () => {
    const r = checkAnswer({ answer: "Since you are undocumented, start with France Services.", cites: ["topic:health-cover"], followUps: [] }, snippets);
    expect(r).toEqual({ ok: false, reason: "guess about the person's status" });
    const fr = checkAnswer({ answer: "Comme vous êtes en situation irrégulière, allez à France Services.", cites: ["topic:health-cover"], followUps: [] }, snippets);
    expect(fr.ok).toBe(false);
  });

  it("accepts a plan and at most three earlier conversation titles, never a town", () => {
    const base = { question: "What next?", situation: { region: "lille" as const }, language: "en" };
    expect(AssistantIn.safeParse({ ...base, plan: summaryWith(), earlier: ["CAF"] }).success).toBe(true);
    expect(AssistantIn.safeParse({ ...base, earlier: ["a", "b", "c", "d"] }).success).toBe(false);
    const parsed = AssistantIn.parse({ ...base, situation: { region: "lille", city: "Roubaix" } });
    expect("city" in parsed.situation).toBe(false);
  });
});

describe("action cards", () => {
  const kinds = (q: string, journey?: Parameters<typeof actionsFor>[1], plan: string[] = []) => actionsFor(retrieve(q, { journey }), journey, plan);

  it("put the emergency call first for an emergency question", () => {
    expect(kinds("What are the emergency numbers?")[0]).toEqual({ kind: "emergency" });
  });

  it("offer the nearest office and the official site for health cover", () => {
    const a = kinds("What should I do about health insurance?");
    expect(a).toContainEqual({ kind: "map", cat: "cpam" });
    expect(a).toContainEqual({ kind: "service", listingId: "ameli", external: true });
  });

  it("offer a document check for a renewal only where a renewal list fits the person", () => {
    expect(kinds("How do I renew my residence permit?", "student-arrival")).toContainEqual({ kind: "check", packId: "student_permit_renewal_lille" });
    expect(kinds("How do I renew my residence permit?", "worker").some((a) => a.kind === "check")).toBe(false);
  });

  it("open the first next step when the person asks what to do next", () => {
    const sum = summaryWith();
    const firstOpen = sum.steps.find((s) => s.status !== "done")!.id;
    const a = actionsFor(retrieve("What should I do next?", { journey: "student-arrival", plan: sum }), "student-arrival", sum.steps.map((s) => s.id));
    expect(a).toContainEqual({ kind: "step", stepId: firstOpen });
  });

  it("open a step only when it is in the person's plan, and never show more than four cards", () => {
    const q = "What should I do about health insurance?";
    const step = retrieve(q, { journey: "student-arrival" }).find((s) => s.kind === "step")!.ref;
    expect(kinds(q, "student-arrival", [step])).toContainEqual({ kind: "step", stepId: step });
    expect(kinds(q, "student-arrival", []).some((a) => a.kind === "step")).toBe(false);
    expect(kinds(q, "student-arrival", [step]).length).toBeLessThanOrEqual(4);
  });
});
