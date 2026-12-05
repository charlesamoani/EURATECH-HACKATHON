import { describe, expect, it } from "vitest";
import { countryPacks, glossary } from "@/lib/content";
import { lookup, sourcedPairs } from "@/lib/words/lookup";

describe("words ladder", () => {
  it("1. curated equivalent first", () => {
    const r = lookup("Ameli", "GH", glossary, countryPacks);
    expect(r.kind).toBe("equivalent");
    if (r.kind === "equivalent") expect(r.equivalent.local).toMatch(/NHIS/);
  });
  it("CAF returns status none for GH, never an invented equivalent", () => {
    const r = lookup("caf", "GH", glossary, countryPacks);
    expect(r.kind).toBe("equivalent");
    if (r.kind === "equivalent") {
      expect(r.equivalent.status).toBe("none");
      expect(r.equivalent.local).toBe("");
    }
  });
  it("2. glossary only for countries without a pack", () => {
    expect(lookup("mairie", "SN", glossary, countryPacks).kind).toBe("glossary");
    expect(lookup("hôtel de ville", "SN", glossary, countryPacks).kind).toBe("glossary");
  });
  it("3. unknown term goes to the AI path", () => {
    expect(lookup("zorglub", "GH", glossary, countryPacks)).toEqual({ kind: "unknown", query: "zorglub" });
  });
  it("landing pairs are Sourced only", () => {
    expect(sourcedPairs(countryPacks.GH).every((e) => e.status === "sourced")).toBe(true);
    expect(sourcedPairs(countryPacks.GH).some((e) => e.termId === "ameli")).toBe(true);
  });
});
