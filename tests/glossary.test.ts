import { describe, expect, it } from "vitest";
import { allSteps, glossary, playbooks } from "@/lib/content";
import { findTerm } from "@/lib/words/lookup";
import { findTerms, linkify, termsIn } from "@/lib/words/linkify";
import { allStepTexts, termSteps } from "@/lib/words/glossarySteps";
import { collectStrings, findBanned } from "@/lib/safety/copyLint";

describe("glossary content", () => {
  it("has at least 80 terms with unique ids", () => {
    expect(glossary.length).toBeGreaterThanOrEqual(80);
    expect(new Set(glossary.map((t) => t.id)).size).toBe(glossary.length);
  });
  it("covers the everyday admin words", () => {
    const ids = new Set(glossary.map((t) => t.id));
    for (const id of [
      "prefecture", "titre-de-sejour", "recepisse", "attestation", "caf", "apl", "cpam", "ameli", "ofii", "cvec", "rib",
      "justificatif-de-domicile", "quittance-de-loyer", "avis-d-imposition", "taxe-d-habitation", "mutuelle",
    ])
      expect(ids.has(id), id).toBe(true);
  });
  it("every term has a plain definition and an example, with no figures", () => {
    for (const t of glossary) {
      expect(t.plain.guided.trim(), t.id).not.toBe("");
      expect(t.plain.standard.trim(), t.id).not.toBe("");
      expect(t.example.fr.trim(), t.id).not.toBe("");
      expect(t.example.en.trim(), t.id).not.toBe("");
      // Names such as C2S are not figures.
      const code = /\b[A-Z]+\d+[A-Z]*\b/g;
      for (const s of [t.plain.guided, t.plain.standard, t.example.fr, t.example.en]) expect(/\d/.test(s.replace(code, "")),`${t.id}: ${s}`).toBe(false);
    }
  });
  it("no banned word in any glossary string", () => {
    const hits = collectStrings(glossary).filter((s) => findBanned(s).length);
    expect(hits).toEqual([]);
  });
  it("search finds the new terms by their French form or short form", () => {
    expect(findTerm("CPAM", glossary)?.id).toBe("cpam");
    expect(findTerm("avis d'imposition", glossary)?.id).toBe("avis-d-imposition");
    expect(findTerm("quittance", glossary)?.id).toBe("quittance-de-loyer");
    expect(findTerm("C2S", glossary)?.id).toBe("complementaire-sante-solidaire");
  });
});

describe("step ids per term", () => {
  const computed = termSteps(glossary, allStepTexts(allSteps(), playbooks));
  it("the stored lists match the step copy (run npm run glossary:steps if not)", () => {
    for (const t of glossary) expect(t.steps, t.id).toEqual(computed[t.id]);
  });
  it("every stored step id is a real journey or playbook step", () => {
    const real = new Set([...allSteps().map((s) => s.id), ...playbooks.flatMap((p) => p.steps.map((s) => `${p.id}/${s.key}`))]);
    for (const t of glossary) for (const s of t.steps) expect(real.has(s), `${t.id} ${s}`).toBe(true);
  });
  it("a step's word chips count as appearances", () => {
    for (const s of allSteps()) for (const w of s.words) expect(glossary.find((t) => t.id === w)?.steps, `${s.id} ${w}`).toContain(s.id);
  });
});

describe("linking terms in step copy", () => {
  const ids = (text: string) => linkify(text, glossary).filter((s) => s.termId).map((s) => s.termId);
  it("keeps the text intact", () => {
    const text = "Ask the CAF for APL, then show your récépissé at the préfecture.";
    expect(linkify(text, glossary).map((s) => s.text).join("")).toBe(text);
    expect(ids(text)).toEqual(["caf", "apl", "recepisse", "prefecture"]);
  });
  it("ignores accents and case for words, but short forms match only in capitals", () => {
    expect(ids("Go to the prefecture.")).toEqual(["prefecture"]);
    expect(ids("Une Préfecture")).toEqual(["prefecture"]);
    expect(ids("the caf and the ter")).toEqual([]);
    expect(ids("a TER pass")).toEqual(["ter"]);
  });
  it("prefers the longest term and never overlaps", () => {
    expect(ids("Bring an attestation d'hébergement.")).toEqual(["attestation-d-hebergement"]);
    expect(ids("Une carte de séjour pluriannuelle")).toEqual(["carte-de-sejour-pluriannuelle"]);
  });
  it("whole words only, and nothing inside a web address", () => {
    expect(ids("Register on etudiant-etranger.ameli.fr")).toEqual([]);
    expect(ids("Cafeteria and ribbon")).toEqual([]);
    expect(ids("See impots.gouv.fr")).toEqual(["impots"]);
  });
  it("accepts a plural and links each term once across a step", () => {
    expect(ids("Two préfectures")).toEqual(["prefecture"]);
    const seen = new Set<string>();
    const a = linkify("Ask the CAF.", glossary, seen);
    const b = linkify("The CAF replies by mail.", glossary, seen);
    expect(a.some((s) => s.termId === "caf")).toBe(true);
    expect(b.some((s) => s.termId)).toBe(false);
  });
  it("does not link red-flag terms or terms marked link: false", () => {
    expect(termsIn("an OQTF letter", glossary)).toEqual([]);
    expect(termsIn("pay the caution", glossary)).toEqual([]);
  });
  it("finds every match position", () => {
    const m = findTerms("CAF, CAF", glossary);
    expect(m.map((x) => [x.start, x.end])).toEqual([[0, 3], [5, 8]]);
  });
});
