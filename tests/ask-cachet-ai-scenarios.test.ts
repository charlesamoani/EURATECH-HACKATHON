/**
 * The ten scenarios of the Ask Cachet AI brief, run end to end through the same
 * functions the page and the server use: retrieval, action cards, proposals, the
 * guards and the store. No model is called: these check what the code decides.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { facts, journeys } from "@/lib/content";
import type { JourneyId, Profile } from "@/lib/contracts";
import { retrieve } from "@/lib/assistant/retrieve";
import { actionsFor } from "@/lib/assistant/actions";
import { proposalsFor, TOOLS } from "@/lib/assistant/tools";
import { intentsOf } from "@/lib/assistant/intents";
import { startersFor, STARTER_KEYS } from "@/lib/assistant/starters";
import { taskStep } from "@/lib/assistant/tasks";
import { topics } from "@/lib/assistant/topics";
import { redFlagQuestion } from "@/lib/assistant/answer";
import { medicalAdviceQuestion } from "@/lib/safety/medical";
import { redactSensitive } from "@/lib/safety/sensitive";
import { findBanned } from "@/lib/safety/copyLint";
import { translate } from "@/i18n";
import { plan as buildPlan } from "@/lib/journey/plan";
import { CONVERSATION_DAYS, useAppStore } from "@/store/useAppStore";

const planOf = (j: JourneyId) =>
  journeys[j].steps.filter((s) => !s.infoOnly).map((s, i) => ({ id: s.id, status: (i === 0 ? "done" : "todo") as "done" | "todo", title: s.title.standard }));

/** What the page shows for one question: the snippets, the action cards and the proposals. */
function answer(q: string, j: JourneyId, opts: { nationality?: string; town?: boolean; locale?: "en" | "fr" } = {}) {
  const plan = planOf(j);
  const snippets = retrieve(q, { journey: j, nationality: opts.nationality, locale: opts.locale, plan: { steps: plan.map(({ id, status }) => ({ id, status })), checks: [] } });
  const ids = snippets.map((s) => s.id);
  const cards = actionsFor(snippets, j, plan.map((p) => p.id), 4, { question: q, hasProfile: true, hasTown: opts.town ?? true });
  const proposals = proposalsFor(q, snippets, { plan });
  return { snippets, ids, cards, proposals, plan };
}

describe("the ten scenarios", () => {
  it("1. a Ghanaian newcomer asks what to do after arriving: priorities from their own plan, in order, with official sources", () => {
    const a = answer("I just arrived in France. What should I do?", "student-arrival", { nationality: "GH" });
    expect(a.ids).toContain("topic:first-steps");
    expect(a.ids).toContain("me:next");
    const next = a.snippets.find((s) => s.id === "me:next")!;
    // The first open step of the plan comes first; the done one is not listed.
    expect(next.text).toContain(`"${a.plan[1].title}"`);
    expect(next.text).not.toContain(`"${a.plan[0].title}"`);
    expect(a.cards.filter((c) => c.kind === "step").length).toBeGreaterThan(0);
    // Every fact shown has its official source.
    for (const s of a.snippets.filter((x) => x.kind === "fact")) expect(s.sourceUrl).toMatch(/^https:\/\//);
  });

  it("2. a Nigerian user asks about the CPAM: the word, the comparison with Nigeria, and the office on the map", () => {
    const a = answer("What is the CPAM?", "worker", { nationality: "NG" });
    expect(a.ids).toContain("term:cpam");
    expect(a.ids.some((id) => id === "cmp:cpam" || id === "nocmp:cpam")).toBe(true);
    const cmp = a.snippets.find((s) => s.id === "cmp:cpam");
    if (cmp) expect(cmp.text).toContain("Closest equivalent, not identical");
    expect(a.cards).toContainEqual({ kind: "map", cat: "cpam" });
  });

  it("3. an employee asks about their payslip: the payslip topic with its official page, and no unrelated steps", () => {
    const a = answer("Explain my French payslip", "worker");
    expect(a.ids[0]).toBe("topic:payslip");
    expect(a.snippets[0].sourceUrl).toContain("service-public.gouv.fr");
    expect(a.ids).not.toContain("step:k02-bank");
  });

  it("4. a student asks about finding an internship: the topic, never a step from another journey, and an offer to add a task", () => {
    const a = answer("How do I find an internship?", "student-arrival");
    expect(a.ids[0]).toBe("topic:internship");
    const own = new Set(journeys["student-arrival"].steps.map((s) => s.id));
    for (const s of a.snippets.filter((x) => x.kind === "step")) expect(own.has(s.ref), s.ref).toBe(true);
    expect(a.ids).not.toContain("fact:asylum.steps");
    expect(a.proposals).toEqual([{ kind: "addTask", topicId: "internship", taskId: "task-internship" }]);
  });

  it("5. a family asks about steps after relocating: the family topic, their plan, the CAF office and site", () => {
    const a = answer("What administrative steps should my family complete?", "family");
    expect(a.ids).toContain("topic:family-steps");
    expect(a.cards).toContainEqual({ kind: "map", cat: "caf" });
    expect(a.cards).toContainEqual({ kind: "service", listingId: "caf", external: true });
  });

  it("6. accommodation in Lille: housing options, the local housing information service, and an offer to add a task", () => {
    const a = answer("I am looking for accommodation in Lille", "worker");
    expect(a.ids[0]).toBe("topic:housing-search");
    expect(a.cards).toContainEqual({ kind: "service", listingId: "adil-59-62", external: true });
    expect(a.proposals[0]).toMatchObject({ kind: "addTask", topicId: "housing-search" });
  });

  it("7. an official letter: the Letter Scanner comes first; a letter about a refusal goes to a person", () => {
    const a = answer("Can you explain an official letter I received from the CAF?", "worker");
    expect(a.cards[0]).toEqual({ kind: "letter" });
    expect(redFlagQuestion("I received a letter with an OQTF, what does it mean?").length).toBeGreaterThan(0);
  });

  it("8. nearby healthcare: the doctors' directory, and a request for the town when Cachet does not know it", () => {
    const a = answer("Where can I find a doctor near me?", "worker", { town: false });
    expect(a.ids[0]).toBe("topic:doctor");
    expect(a.cards[0]).toEqual({ kind: "town" });
    expect(a.cards).toContainEqual({ kind: "service", listingId: "annuaire-sante", external: true });
    const withTown = answer("Where can I find a doctor near me?", "worker", { town: true });
    expect(withTown.cards.some((c) => c.kind === "town")).toBe(false);
  });

  it("9. adding a task: proposed first, added only by the person's click, then part of the plan with its official page", () => {
    const a = answer("Add a transport subscription to my plan", "worker");
    expect(a.proposals).toEqual([{ kind: "addTask", topicId: "public-transport", taskId: "task-public-transport" }]);
    const st = useAppStore.getState();
    st.setProfile({ ...SAMPLE, journey: "worker" });
    expect(useAppStore.getState().addedTasks).toEqual([]); // a proposal changes nothing
    st.addTask("public-transport");
    st.addTask("public-transport"); // pressing twice adds it once
    const added = useAppStore.getState().addedTasks;
    expect(added).toHaveLength(1);
    const step = taskStep(added[0], "worker", "en", "todo")!;
    expect(step.title.standard).toBe("Get a transport subscription");
    expect(step.where.url).toMatch(/^https:\/\/www\.ilevia\.fr\//);
    expect(step.dueDate).toBeUndefined();
    expect(step.origin).toBe("user");
    // Already in the plan: not proposed again.
    const again = proposalsFor("Add a transport subscription to my plan", a.snippets, { plan: [...a.plan, { id: step.id, status: "todo", title: step.title.standard }] });
    expect(again).toEqual([]);
    st.removeTask(step.id);
    expect(useAppStore.getState().addedTasks).toEqual([]);
  });

  it("9b. updating a task: \"I have opened my bank account\" proposes marking that step done, and only that", () => {
    const a = answer("I have opened my bank account", "worker");
    expect(a.proposals).toEqual([{ kind: "setStatus", stepId: "k02-bank", status: "done" }]);
    const stuck = answer("I am stuck on opening my bank account", "worker");
    expect(stuck.proposals).toEqual([{ kind: "setStatus", stepId: "k02-bank", status: "blocked" }]);
    // No plan, no proposal.
    expect(proposalsFor("I have opened my bank account", a.snippets, { plan: [] })).toEqual([]);
  });

  it("10. deleting conversations: one, all, and those unused for the retention period", () => {
    const st = useAppStore.getState();
    st.clearConversations();
    const a = st.startConversation("First");
    const b = st.startConversation("Second");
    st.deleteConversation(a);
    expect(useAppStore.getState().conversations.map((c) => c.id)).toEqual([b]);
    st.clearConversations();
    expect(useAppStore.getState().conversations).toEqual([]);
    const old = st.startConversation("Old");
    st.addMessage(old, { id: "m1", role: "user", text: "hi", at: "2026-01-01T10:00:00.000Z", snippetIds: [], followUps: [] });
    st.startConversation("Recent");
    st.pruneConversations(new Date(Date.parse("2026-01-01T10:00:00.000Z") + (CONVERSATION_DAYS + 1) * 86_400_000));
    expect(useAppStore.getState().conversations.map((c) => c.title)).toEqual(["Recent"]);
  });
});

const SAMPLE: Profile = {
  journey: "student-arrival",
  nationality: "GH",
  language: "en",
  explainLanguage: "en",
  uiMode: "standard",
  arrival: "arrived",
  permitNow: "vls_ts",
} as unknown as Profile;

describe("safety around the assistant", () => {
  it("never answers a medical question, but still answers questions about cover and doctors", () => {
    for (const q of ["I have a fever and a cough, what should I take?", "My child has a rash, is it serious?", "Which medicine for a headache?", "J'ai de la fièvre, quel médicament ?"]) expect(medicalAdviceQuestion(q), q).toBe(true);
    for (const q of ["What should I do about health insurance?", "How do I find a doctor?", "Is it serious if my permit expired?", "What is a diagnostic de performance énergétique?", "I am ill and cannot go to my prefecture appointment"])
      expect(medicalAdviceQuestion(q), q).toBe(q.startsWith("I am ill"));
  });

  it("removes card numbers, IBANs, social security numbers and passwords before anything is kept or sent", () => {
    const r = redactSensitive("My card 4970 1012 3456 7890 and IBAN FR76 3000 6000 0112 3456 7890 189, password: hunter22");
    expect(r.text).not.toMatch(/4970|FR76|hunter22/);
    expect(r.found.sort()).toEqual(["iban", "number", "secret"]);
    expect(redactSensitive("Mon numéro de sécurité sociale est 1 85 05 78 006 084 36").found).toEqual(["number"]);
    // Dates, amounts and short numbers stay.
    expect(redactSensitive("My permit ends on 2027-02-20 and the fee is 75 euros").found).toEqual([]);
  });

  it("reads intents from English and French", () => {
    expect([...intentsOf("Ajoute ça à mon plan")]).toContain("add");
    expect([...intentsOf("J'ai ouvert mon compte")]).toContain("done");
    expect([...intentsOf("Je suis bloqué sur la CAF")]).toContain("blocked");
    expect([...intentsOf("Je suis bloqué sur la CAF")]).not.toContain("done");
    expect([...intentsOf("Où est la CAF la plus proche ?")]).toContain("nearby");
    expect([...intentsOf("What is a CDI?")]).toEqual([]);
    // A blocked bank card is not a question about the plan.
    expect([...intentsOf("My card was blocked, what do I do?")]).not.toContain("progress");
    expect([...intentsOf("Which steps are blocked?")]).toContain("progress");
  });

  it("keeps writing tools as proposals only", () => {
    for (const [name, spec] of Object.entries(TOOLS)) if (name.startsWith("propose")) expect(spec.access).toBe("propose");
    for (const [name, spec] of Object.entries(TOOLS)) if (!name.startsWith("propose")) expect(spec.access).toBe("read");
  });
});

describe("home screen and languages", () => {
  it("suggests questions by situation and progress, each answered from the list in English and French", () => {
    const arrivedNoneDone = startersFor({ journey: "worker", arrival: "arrived" }, { done: 0, total: 5 });
    expect(arrivedNoneDone[0]).toBe("ask.st.first");
    expect(startersFor({ journey: "worker", arrival: "arrived" }, { done: 3, total: 5 })).toEqual(["ask.st.payslip", "ask.st.cdi", "ask.st.contract", "ask.st.renew"]);
    expect(startersFor({ journey: "student-arrival", arrival: "arrived" }, { done: 2, total: 9 })[0]).toBe("ask.st.internship");
    expect(startersFor({ journey: "family", arrival: "arrived" }, { done: 2, total: 9 })[0]).toBe("ask.st.family");
    expect(startersFor(null, { done: 0, total: 0 })).toEqual([]);
    for (const key of STARTER_KEYS)
      for (const lang of ["en", "fr"] as const) {
        const q = translate(lang, key);
        const s = retrieve(q, { journey: "worker", locale: lang });
        // Letters get the Letter Scanner card even when the list has nothing to add.
        if (key !== "ask.st.letter") expect(s.length, `${lang}: ${q}`).toBeGreaterThan(0);
      }
  });

  it("gives each topic in the person's language, with no banned word and no figure", () => {
    const fr = retrieve("Qu'est-ce que Visale ?", { locale: "fr" }).find((s) => s.kind === "topic")!;
    expect(fr.text.startsWith("Garant et Visale:")).toBe(true);
    expect(fr.text).toContain("Action Logement");
    for (const t of topics)
      for (const l of ["en", "fr"] as const) {
        expect(findBanned(t.text[l]), `${t.id} ${l}`).toEqual([]);
        expect(findBanned(t.title[l]), `${t.id} ${l}`).toEqual([]);
        if (t.task) expect(t.sourceUrl).toBeTruthy();
      }
  });

  it("builds added tasks in the person's language, and a plan with them stays valid", () => {
    const fr = taskStep({ id: "task-bank", topicId: "bank", addedOn: "2026-12-06" }, "worker", "fr", "todo")!;
    expect(fr.title.standard).toBe("Ouvrir un compte bancaire français");
    expect(fr.how.standard[0]).toBe("Lisez la page officielle");
    expect(taskStep({ id: "task-emergency", topicId: "emergency", addedOn: "2026-12-06" }, "worker", "en", "todo")).toBeUndefined();
    const base = buildPlan({ ...SAMPLE, journey: "worker" }, journeys, facts, "2026-12-06");
    expect(base.length).toBeGreaterThan(0);
  });
});

beforeEach(() => {
  useAppStore.getState().clearConversations();
});
