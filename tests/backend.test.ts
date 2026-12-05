import { describe, expect, it } from "vitest";
import { formatCode, hasMagic, newCode, normaliseCode, BACKUP_MAGIC } from "@/lib/backupFormat";
import { guard } from "@/lib/guard";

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
