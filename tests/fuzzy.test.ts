import { describe, expect, it } from "vitest";
import { FUZZY_CLOSE, FUZZY_MATCH, normaliseName, similarity } from "@/lib/engine/fuzzy";

describe("fuzzy names", () => {
  it("ignores case, accents, punctuation and order", () => {
    expect(normaliseName("Éxample, Ama")).toBe("AMA EXAMPLE");
    expect(similarity("AMA EXAMPLE", "Example Ama")).toBe(1);
  });
  it("thresholds", () => {
    expect(FUZZY_MATCH).toBe(0.92);
    expect(FUZZY_CLOSE).toBe(0.85);
    expect(similarity("Ama Example", "Ama Exampl")).toBeGreaterThanOrEqual(0.9);
    expect(similarity("Kwame Example", "Kofi Mensah-Example")).toBeLessThan(0.85);
  });
});
