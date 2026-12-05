import { describe, expect, it } from "vitest";
import { academicYear, normaliseAcademicYear } from "@/lib/engine/academicYear";

describe("academic year", () => {
  it("31 Aug vs 1 Sep", () => {
    expect(academicYear("2026-08-31")).toBe("2025-2026");
    expect(academicYear("2026-09-01")).toBe("2026-2027");
    expect(academicYear("2027-01-15")).toBe("2026-2027");
  });
  it("normalises formats", () => {
    expect(normaliseAcademicYear("2026/2027")).toBe("2026-2027");
    expect(normaliseAcademicYear("2026-27")).toBe("2026-2027");
    expect(normaliseAcademicYear("Année 2026 - 2027")).toBe("2026-2027");
    expect(normaliseAcademicYear("2026-2028")).toBeNull();
    expect(normaliseAcademicYear("sometime")).toBeNull();
  });
});
