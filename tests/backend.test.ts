import { describe, expect, it } from "vitest";
import { formatCode, hasMagic, newCode, normaliseCode, BACKUP_MAGIC } from "@/lib/backupFormat";
import { levelFor, streakFor, weekFor, xpFor } from "@/lib/game";
import { guard } from "@/lib/guard";
import type { PlanStep, Report } from "@/lib/contracts";

describe("backup codes", () => {
  it("makes 12-character codes from the safe alphabet", () => {
    const code = newCode((n) => new Uint8Array(Array.from({ length: n }, (_, i) => i * 7)));
    expect(code).toHaveLength(12);
    expect(normaliseCode(code)).toBe(code);
  });
  it("accepts dashes, spaces and lower case", () => {
    expect(normaliseCode("abcd-efgh-jkmn")).toBe("ABCDEFGHJKMN");
    expect(normaliseCode("ABCD EFGH JKMN")).toBe("ABCDEFGHJKMN");
  });
  it("rejects short codes and ambiguous letters", () => {
    expect(normaliseCode("ABCD-EFGH")).toBeNull();
    expect(normaliseCode("ABCD-EFGH-JKM0")).toBeNull();
    expect(normaliseCode("ABCD-EFGH-JKMI")).toBeNull();
  });
  it("formats in groups of four", () => {
    expect(formatCode("ABCDEFGHJKMN")).toBe("ABCD-EFGH-JKMN");
  });
  it("only accepts the Cachet backup layout", () => {
    const good = new Uint8Array(64);
    good.set(new TextEncoder().encode(BACKUP_MAGIC));
    expect(hasMagic(good)).toBe(true);
    expect(hasMagic(new Uint8Array(64))).toBe(false);
    expect(hasMagic(new TextEncoder().encode(BACKUP_MAGIC))).toBe(false);
  });
});

describe("progress rewards", () => {
  const step = (status: PlanStep["status"]) => ({ status }) as PlanStep;
  it("gives 50 per done step and 100 per clean check", () => {
    const reports = { a: { noBlockingIssues: true } as Report, b: { noBlockingIssues: false } as Report };
    expect(xpFor([step("done"), step("done"), step("todo")], reports)).toBe(200);
  });
  it("levels every 250", () => {
    expect(levelFor(0)).toMatchObject({ level: 1, into: 0 });
    expect(levelFor(260)).toMatchObject({ level: 2, into: 10 });
  });
  it("counts days in a row up to today or yesterday", () => {
    expect(streakFor(["2026-12-03", "2026-12-04", "2026-12-05"], "2026-12-05")).toBe(3);
    expect(streakFor(["2026-12-03", "2026-12-04"], "2026-12-05")).toBe(2);
    expect(streakFor(["2026-12-01", "2026-12-05"], "2026-12-05")).toBe(1);
    expect(streakFor([], "2026-12-05")).toBe(0);
  });
  it("lists the last seven days, oldest first", () => {
    const w = weekFor(["2026-12-05"], "2026-12-05");
    expect(w).toHaveLength(7);
    expect(w[0].day).toBe("2026-11-29");
    expect(w[6]).toMatchObject({ day: "2026-12-05", visited: true, isToday: true });
  });
});

describe("guard without a database", () => {
  const req = (headers: Record<string, string>) => new Request("http://localhost:3000/api/x", { method: "POST", headers });
  it("blocks foreign origins before counting", async () => {
    const g = await guard(req({ origin: "https://evil.example" }), { NODE_ENV: "production", ALLOWED_ORIGIN: "https://cachet.example" });
    expect(g?.code).toBe("FORBIDDEN_ORIGIN");
  });
  it("applies a smaller size limit when asked", async () => {
    const g = await guard(req({ origin: "http://localhost:3000", "content-length": String(2 * 1024 * 1024) }), { NODE_ENV: "development" }, 1024 * 1024);
    expect(g?.code).toBe("TOO_LARGE");
  });
  it("lets a local request through in development", async () => {
    expect(await guard(req({ origin: "http://localhost:3000" }), { NODE_ENV: "development", DAILY_REQUEST_CAP: "1000" })).toBeNull();
  });
});
