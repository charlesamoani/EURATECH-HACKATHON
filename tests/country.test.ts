import { describe, expect, it } from "vitest";
import { bestSourcedCountry, compare, countryIntel, featuredPair, packCountries } from "@/lib/country/intel";
import { countryPacks } from "@/lib/content";

describe("country intelligence (test A)", () => {
  it("a person from Ghana asking about CPAM gets the sourced NHIS comparison, through Ameli", () => {
    const r = compare("CPAM", "GH");
    expect(r.kind).toBe("related");
    if (r.kind === "related") {
      expect(r.via.id).toBe("ameli");
      expect(r.equivalent.local).toMatch(/NHIS/);
      expect(r.equivalent.status).toBe("sourced");
    }
  });
  it("a person from Nigeria asking about CPAM gets the Nigeria line, marked draft", () => {
    const r = compare("CPAM", "NG");
    expect(r.kind).toBe("related");
    if (r.kind === "related") {
      expect(r.equivalent.local).toMatch(/NHIA/);
      expect(r.equivalent.status).toBe("draft");
    }
  });
  it("an unsupported comparison is said plainly, never invented", () => {
    expect(compare("CPAM", "JP")).toMatchObject({ kind: "glossary", reason: "nopack" });
    // The US pack says no equivalent of Ameli is known: no line through it either.
    expect(compare("CPAM", "US")).toMatchObject({ kind: "glossary", reason: "noentry" });
    expect(compare("", "GH").kind).toBe("unknown");
  });
  it("summarises a country from the registry only", () => {
    const gh = countryIntel("gh");
    expect(gh).toMatchObject({ code: "GH", name: "Ghana", hasPack: true });
    expect(gh.counts.sourced).toBeGreaterThan(0);
    const jp = countryIntel("JP");
    expect(jp.hasPack).toBe(false);
    expect(jp.counts).toEqual({ sourced: 0, draft: 0, none: 0 });
  });
  it("picks a showcase pair from data, sourced first, and nothing for a country without a pack", () => {
    expect(featuredPair("GH")?.equivalent.status).toBe("sourced");
    expect(featuredPair("NG")?.equivalent.status).toBe("draft");
    expect(featuredPair("JP")).toBeUndefined();
    const best = bestSourcedCountry();
    expect(best && countryPacks[best].entries.some((e) => e.status === "sourced")).toBe(true);
    expect(packCountries().length).toBe(Object.keys(countryPacks).length);
  });
});
