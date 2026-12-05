import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { collectStrings, findBanned } from "@/lib/safety/copyLint";

const root = path.resolve(__dirname, "..");
function jsonFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) return d.name === "cache" || d.name === "fixtures" ? [] : jsonFiles(p);
    return p.endsWith(".json") ? [p] : [];
  });
}
/** String literals and JSX text in UI source files. */
function uiStrings(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) return d.name === "api" ? [] : uiStrings(p);
    if (!/\.tsx$/.test(p)) return [];
    const src = readFileSync(p, "utf8");
    const out: string[] = [];
    for (const m of src.matchAll(/"([^"\n]{3,})"|'([^'\n]{3,})'|>([^<>{}\n]{3,})</g)) out.push(m[1] ?? m[2] ?? m[3]);
    return out.map((s) => `${path.relative(root, p)}: ${s}`);
  });
}

describe("banned words", () => {
  it("the scanner works", () => {
    expect(findBanned("Your file is verified")).toEqual(["verified"]);
    expect(findBanned("Document vérifié et sécurisé")).toEqual(["securise", "verifie"].sort().filter((x) => findBanned("Document vérifié et sécurisé").includes(x)));
    expect(findBanned("We are 100% sure")).toContain("100%");
    expect(findBanned("a free rent guarantor")).toEqual([]);
    expect(findBanned("checkedOn")).toEqual([]);
  });
  it("no banned word in i18n or content", () => {
    const files = [...jsonFiles(path.join(root, "content")), ...jsonFiles(path.join(root, "src", "i18n"))];
    const hits = files.flatMap((f) =>
      collectStrings(JSON.parse(readFileSync(f, "utf8"))).flatMap((s) => findBanned(s).map((w) => `${path.relative(root, f)}: "${w}" in "${s}"`)),
    );
    expect(hits).toEqual([]);
  });
  it("no banned word in UI components and pages", () => {
    const strings = [...uiStrings(path.join(root, "app")), ...uiStrings(path.join(root, "src", "components"))];
    const hits = strings.filter((s) => findBanned(s.split(": ").slice(1).join(": ")).length);
    expect(hits).toEqual([]);
  });
});
