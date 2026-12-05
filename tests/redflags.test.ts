import { describe, expect, it } from "vitest";
import { RED_FLAG_TERMS, scanRedFlags } from "@/lib/safety/redflags";
import { decideLetter } from "@/lib/letter/analyze";
import { sampleManifest } from "@/lib/engine/cache";

const accented: Record<string, string> = {
  "refus de sejour": "refus de séjour",
  "delai de recours": "délai de recours",
  "garde a vue": "garde à vue",
  "assignation a residence": "assignation à résidence",
  "retention administrative": "rétention administrative",
  "centre de retention": "centre de rétention",
  "reglement Dublin": "règlement Dublin",
  "decision de transfert": "décision de transfert",
};

describe("red flags", () => {
  it.each(RED_FLAG_TERMS.map((t) => [t]))("detects %s, plain and accented, any case", (t) => {
    expect(scanRedFlags(`Bonjour. ${t.toUpperCase()} ici.`)).toContain(t);
    if (accented[t]) expect(scanRedFlags(`Texte : ${accented[t]}.`)).toContain(t);
  });
  it("convocation only when the sender is police, gendarmerie, parquet or tribunal", () => {
    expect(scanRedFlags("Vous avez une convocation.", "OFII Lille")).not.toContain("convocation");
    expect(scanRedFlags("Vous avez une convocation.", "Commissariat de police")).toContain("convocation");
  });
  it("does not match inside other words", () => {
    expect(scanRedFlags("Les fraudeurs")).not.toContain("fraude");
  });
  it("sample prefecture letter stops with no draft; OFII letter gets a draft", () => {
    const pref = sampleManifest.find((s) => s.fileName === "letter-prefecture-sample.svg")!.letter!;
    const ofii = sampleManifest.find((s) => s.fileName === "letter-ofii-sample.svg")!.letter!;
    const a = decideLetter(pref);
    expect(a.stop).toBe(true);
    expect(a.draftReply).toBeUndefined();
    const b = decideLetter(ofii);
    expect(b.stop).toBe(false);
    expect(b.draftReply?.fr).toMatch(/\[Votre prénom et nom\]/);
    expect(b.earliestDeadline).toBe("2027-01-14");
  });
  it("containsLegalDecision alone stops drafting", () => {
    const ofii = sampleManifest.find((s) => s.fileName === "letter-ofii-sample.svg")!.letter!;
    expect(decideLetter({ ...ofii, containsLegalDecision: true }).draftReply).toBeUndefined();
  });
});
