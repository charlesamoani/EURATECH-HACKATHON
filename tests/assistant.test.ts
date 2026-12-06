import { describe, expect, it } from "vitest";
import { retrieve, snippetsById, tokens } from "@/lib/assistant/retrieve";
import { checkAnswer, followUpsFor, redFlagQuestion, AssistantIn } from "@/lib/assistant/answer";
import { facts } from "@/lib/content";
import { showFigure, factDisplay } from "@/lib/facts";
import { requestAiAnswer } from "@/lib/assistant/request";

describe("assistant retrieval (test C)", () => {
  it("uses the person's country: a question about CPAM from Ghana brings the NHIS line", () => {
    const s = retrieve("What is the CPAM?", { nationality: "GH", journey: "student-arrival" });
    expect(s.map((x) => x.id)).toContain("term:cpam");
    const cmp = s.find((x) => x.id === "cmp:cpam");
    expect(cmp?.text).toMatch(/NHIS/);
    expect(cmp?.text).toMatch(/through Ameli/);
  });
  it("says plainly when a country has no comparison", () => {
    const s = retrieve("What is the CPAM?", { nationality: "JP" });
    expect(s.find((x) => x.id === "nocmp:cpam")?.text).toMatch(/no comparison/);
  });
  it("finds steps of the person's journey and the facts behind them, with their sources", () => {
    const s = retrieve("How do I validate my visa online?", { journey: "student-arrival", nationality: "GH" });
    const step = s.find((x) => x.kind === "step");
    expect(step).toBeDefined();
    const fact = s.find((x) => x.kind === "fact");
    expect(fact?.sourceUrl).toMatch(/^https:\/\//);
    expect(fact?.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("never carries the figure of a fact that is still to verify", () => {
    for (const f of facts.filter((x) => !showFigure(x) && x.value)) {
      const s = retrieve(f.statement, {});
      const snip = s.find((x) => x.id === `fact:${f.id}`);
      if (snip) expect(snip.text).not.toContain(factDisplay({ ...f, confidence: "official" }));
    }
  });
  it("returns nothing for a question outside the list, and the same ids twice", () => {
    expect(retrieve("zorglub quantum banana", {})).toEqual([]);
    const ctx = { nationality: "NG", journey: "student-arrival" as const };
    const a = retrieve("Where do I get health insurance? Ameli?", ctx);
    expect(snippetsById("Where do I get health insurance? Ameli?", ctx, a.map((x) => x.id))).toEqual(a);
  });
  it("drops filler words", () => {
    expect(tokens("How do I open a bank account in France?")).toEqual(["open", "bank", "account", "france"]);
  });
});

describe("assistant answer checks", () => {
  const snippets = [
    { id: "step:s07-bank", text: "Open a French bank account. Most steps need a RIB." },
    { id: "fact:vlsts.deadline", text: "Validate the visa within 3 months of arrival." },
  ];
  it("stops a red-flag question before any model", () => {
    expect(redFlagQuestion("I received an OQTF, what do I do?").length).toBeGreaterThan(0);
    expect(redFlagQuestion("How do I open a bank account?")).toEqual([]);
  });
  it("accepts an answer that rewords cited snippets", () => {
    const r = checkAnswer({ answer: "You have 3 months after arrival to validate your visa.", cites: ["fact:vlsts.deadline"], followUps: ["How do I open a bank account?"] }, snippets);
    expect(r.ok).toBe(true);
  });
  it("refuses an invented number, an unknown source, a link, a promise or a banned word", () => {
    expect(checkAnswer({ answer: "You have 6 months.", cites: ["fact:vlsts.deadline"] }, snippets)).toMatchObject({ ok: false });
    expect(checkAnswer({ answer: "Open an account.", cites: ["fact:made-up"] }, snippets)).toMatchObject({ ok: false });
    expect(checkAnswer({ answer: "See https://example.org", cites: ["step:s07-bank"] }, snippets)).toMatchObject({ ok: false });
    expect(checkAnswer({ answer: "You are eligible, so it will work.", cites: ["step:s07-bank"] }, snippets)).toMatchObject({ ok: false });
    expect(checkAnswer({ answer: "Your file is approved.", cites: ["step:s07-bank"] }, snippets)).toMatchObject({ ok: false });
    expect(checkAnswer({ answer: "Fine.", cites: [] }, snippets)).toMatchObject({ ok: false });
  });
  it("a number from a snippet the answer did not cite does not count", () => {
    expect(checkAnswer({ answer: "3 months.", cites: ["step:s07-bank"] }, snippets)).toMatchObject({ ok: false });
  });
  it("sends only a small situation, never a full profile", () => {
    const parsed = AssistantIn.parse({ question: "Hello there", situation: { nationality: "GH", name: "Ama" }, history: [] });
    expect(parsed.situation).toEqual({ nationality: "GH" });
  });
  it("suggests follow-ups from what was found", () => {
    const s = retrieve("What is the CAF?", { journey: "student-arrival" });
    const f = followUpsFor(s, "en", () => "Open a bank account", (id) => (id === "caf" ? "CAF" : undefined));
    expect(f.length).toBeGreaterThan(0);
    expect(f.length).toBeLessThanOrEqual(3);
  });
});

describe("assistant request outcomes", () => {
  const body = { question: "What is the CAF?", situation: {}, language: "en", history: [] };
  const reply = (status: number, json: unknown) => async () => new Response(JSON.stringify(json), { status, headers: { "content-type": "application/json" } });
  it("maps each server answer to what the page shows", async () => {
    expect(await requestAiAnswer(body, reply(200, { answer: "The CAF pays housing help.", cites: ["term:caf"], followUps: [] }))).toMatchObject({ kind: "ok", cites: ["term:caf"] });
    expect(await requestAiAnswer(body, reply(503, { error: { code: "NOT_CONFIGURED" } }))).toEqual({ kind: "off" });
    expect(await requestAiAnswer(body, reply(429, { error: { code: "RATE_LIMITED" } }))).toEqual({ kind: "busy" });
    expect(await requestAiAnswer(body, reply(502, { error: { code: "AI_INVALID" } }))).toEqual({ kind: "invalid" });
    expect(await requestAiAnswer(body, reply(504, { error: { code: "AI_ERROR" } }))).toEqual({ kind: "error" });
    expect(await requestAiAnswer(body, async () => { throw new Error("offline"); })).toEqual({ kind: "error" });
  });
});
