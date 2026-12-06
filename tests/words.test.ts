import { describe, expect, it } from "vitest";
import { countryPacks, glossary } from "@/lib/content";
import { isUsableEquivalent, lookup, sourcedPairs } from "@/lib/words/lookup";

describe("words ladder", () => {
  it("1. curated equivalent first", () => {
    const r = lookup("Ameli", "GH", glossary, countryPacks);
    expect(r.kind).toBe("equivalent");
    if (r.kind === "equivalent") expect(r.equivalent.local).toMatch(/NHIS/);
  });
  it("CAF for GH is 'no equivalent known', never an invented or empty equivalent", () => {
    const r = lookup("caf", "GH", glossary, countryPacks);
    expect(r.kind).toBe("glossary");
    if (r.kind === "glossary") {
      expect(r.reason).toBe("none");
      expect(r.term.id).toBe("caf");
    }
  });
  it("2. glossary only for countries without a pack", () => {
    for (const q of ["mairie", "hôtel de ville"]) {
      const r = lookup(q, "JP", glossary, countryPacks);
      expect(r.kind).toBe("glossary");
      if (r.kind === "glossary") {
        expect(r.reason).toBe("nopack");
        expect(r.term.id).toBe("mairie");
      }
    }
  });
  it("2b. a pack without a line for the term says so", () => {
    const r = lookup("RIB", "SN", glossary, countryPacks);
    expect(r).toMatchObject({ kind: "glossary", reason: "noentry" });
  });
  it("3. unknown term: not in the glossary yet, with the AI option", () => {
    expect(lookup("zorglub", "GH", glossary, countryPacks)).toMatchObject({ kind: "unknown", query: "zorglub", aiOption: true });
  });
  it("3b. unknown phrase still offers the closest glossary terms", () => {
    const r = lookup("casier xyz", "SN", glossary, countryPacks);
    expect(r.kind).toBe("unknown");
    if (r.kind === "unknown") expect(r.closest.map((t) => t.id)).toContain("casier-judiciaire");
  });
  it("landing pairs are Sourced only", () => {
    expect(sourcedPairs(countryPacks.GH).every((e) => e.status === "sourced")).toBe(true);
    expect(sourcedPairs(countryPacks.GH).some((e) => e.termId === "ameli")).toBe(true);
  });
});

describe("francophone packs (SN, CI, CM)", () => {
  const COMMON = ["acte-de-naissance", "casier-judiciaire", "certificat-de-scolarite", "attestation-d-hebergement", "mairie", "prefecture"];
  const NEW = ["SN", "CI", "CM"] as const;

  it("are registered under their country code", () => {
    for (const c of NEW) expect(countryPacks[c]?.country).toBe(c);
  });
  it("cover the common admin terms", () => {
    for (const c of NEW) {
      const ids = countryPacks[c].entries.map((e) => e.termId);
      for (const id of COMMON) expect(ids, `${c} ${id}`).toContain(id);
    }
  });
  it("are draft or none only, with no figures, until a person reviews them", () => {
    for (const c of NEW) {
      const p = countryPacks[c];
      for (const e of p.entries) {
        expect(["draft", "none"], `${c} ${e.termId}`).toContain(e.status);
        expect([e.local, ...e.same, ...e.differences].join(" "), `${c} ${e.termId}`).not.toMatch(/\d/);
      }
      for (const l of p.levels) expect(l.status).toBe("draft");
      expect([...p.levels.flatMap((l) => [l.local, l.role]), ...p.openPoints].join(" ")).not.toMatch(/\d/);
      expect(sourcedPairs(p)).toEqual([]);
    }
  });
  it("give the local name for mairie, acte de naissance and casier judiciaire", () => {
    const mairie = lookup("mairie", "SN", glossary, countryPacks);
    expect(mairie.kind).toBe("equivalent");
    if (mairie.kind === "equivalent") expect(mairie.equivalent.local).toMatch(/Mairie/);

    const birth = lookup("acte de naissance", "CI", glossary, countryPacks);
    expect(birth.kind).toBe("equivalent");
    if (birth.kind === "equivalent") expect(birth.equivalent.differences.join(" ")).toMatch(/copie intégrale/);

    const record = lookup("criminal record", "CM", glossary, countryPacks);
    expect(record.kind).toBe("equivalent");
    if (record.kind === "equivalent") expect(record.equivalent.local).toMatch(/casier judiciaire/i);
  });
  it("say 'no equivalent known' for attestation d'hébergement, with the reason", () => {
    for (const c of NEW) {
      const r = lookup("attestation d'hébergement", c, glossary, countryPacks);
      expect(r.kind).toBe("glossary");
      if (r.kind === "glossary") {
        expect(r.reason).toBe("none");
        expect(r.note).toBeTruthy();
      }
    }
  });
});

describe("every pack", () => {
  const glossaryIds = new Set(glossary.map((t) => t.id));
  it("points at glossary terms and its own country", () => {
    for (const [code, p] of Object.entries(countryPacks)) {
      expect(p.country).toBe(code);
      for (const e of p.entries) {
        expect(glossaryIds.has(e.termId), `${code} ${e.termId}`).toBe(true);
        expect(e.country).toBe(code);
      }
    }
  });
  it("has a local name exactly when the status is not none", () => {
    for (const [code, p] of Object.entries(countryPacks)) {
      for (const e of p.entries) {
        if (e.status === "none") expect(e.local, `${code} ${e.termId}`).toBe("");
        else expect(e.local.trim(), `${code} ${e.termId}`).not.toBe("");
      }
    }
  });
  it("never yields an empty 'Closest in ...' result for any term and country", () => {
    for (const country of [...Object.keys(countryPacks), "JP"]) {
      for (const term of glossary) {
        const r = lookup(term.fr, country, glossary, countryPacks);
        expect(r.kind, `${country} ${term.id}`).not.toBe("unknown");
        if (r.kind === "equivalent") expect(isUsableEquivalent(r.equivalent), `${country} ${term.id}`).toBe(true);
      }
    }
  });
});

describe("packs for many countries", () => {
  it("has a pack for at least thirty countries, one per file", async () => {
    const { readdirSync } = await import("node:fs");
    const files = readdirSync("content/equivalents").filter((f) => f.endsWith(".json"));
    expect(Object.keys(countryPacks).length).toBe(files.length);
    expect(files.length).toBeGreaterThanOrEqual(30);
  });
  it("each new pack is draft or none, with no figures, a levels table and open points", () => {
    for (const [code, p] of Object.entries(countryPacks)) {
      if (code === "GH") continue;
      for (const e of p.entries) expect(["draft", "none"], `${code} ${e.termId}`).toContain(e.status);
      expect(/\d/.test(JSON.stringify({ ...p, country: "" })), code).toBe(false);
      expect(p.levels.length, code).toBe(4);
      expect(p.openPoints.length, code).toBeGreaterThan(0);
    }
  });
  it("each covers the town hall, the State's office, the birth record and the criminal record", () => {
    for (const [code, p] of Object.entries(countryPacks)) {
      const terms = new Set(p.entries.map((e) => e.termId));
      for (const id of ["mairie", "prefecture", "acte-de-naissance", "casier-judiciaire"]) expect(terms.has(id), `${code} ${id}`).toBe(true);
    }
  });
  it("names local things for a few countries, and flags false friends", () => {
    // No CPAM line in the Morocco pack: the answer goes through Ameli, and says so.
    expect(lookup("CPAM", "MA", glossary, countryPacks)).toMatchObject({ kind: "related", via: { id: "ameli" } });
    const ma = lookup("ameli", "MA", glossary, countryPacks);
    expect(ma.kind === "equivalent" && ma.equivalent.local).toMatch(/CNSS/);
    const br = lookup("mairie", "BR", glossary, countryPacks);
    expect(br.kind === "equivalent" && br.equivalent.differences.join(" ")).toMatch(/prefeitura is a city hall/);
    const us = lookup("ameli", "US", glossary, countryPacks);
    expect(us).toMatchObject({ kind: "glossary", reason: "none" });
  });
  it("a country with no pack still gets the plain glossary meaning", () => {
    expect(countryPacks.JP).toBeUndefined();
    expect(lookup("prefecture", "JP", glossary, countryPacks)).toMatchObject({ kind: "glossary", reason: "nopack" });
  });
});
