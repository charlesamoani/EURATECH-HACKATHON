/**
 * Facts: every amount, deadline or rule shown to a user comes from here.
 * A fact with confidence "toVerify" never prints a figure.
 */
import type { Fact, ShownFact } from "./contracts";
import { facts as allFacts } from "./content";

const FACT_TOKEN = /\{\{fact:([a-z0-9.\-]+)\}\}/gi;
export const STALE_AFTER_DAYS = 90;

export function getFact(id: string, list: Fact[] = allFacts): Fact | undefined {
  return list.find((f) => f.id === id);
}

export function showFigure(f: Fact): boolean {
  return f.confidence !== "toVerify" && !!f.value;
}

export function toShown(f: Fact): ShownFact {
  return { ...f, showFigure: showFigure(f) };
}

export function factDisplay(f: Fact): string {
  if (!showFigure(f)) return "";
  return f.unit ? `${f.value} ${f.unit}` : (f.value as string);
}

/** Replace {{fact:id}} with the fact value, or nothing when the fact is toVerify or missing. */
export function resolveText(text: string, list: Fact[] = allFacts): string {
  return text
    .replace(FACT_TOKEN, (_, id: string) => {
      const f = getFact(id, list);
      return f ? factDisplay(f) : "";
    })
    .replace(/\s+([.,;:)])/g, "$1")
    .replace(/\(\s*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function factIdsIn(text: string): string[] {
  return [...text.matchAll(FACT_TOKEN)].map((m) => m[1]);
}

/** Text with fact tokens removed; used by the figure lint. */
export function stripFactTokens(text: string): string {
  return text.replace(FACT_TOKEN, "");
}

export function isStale(f: Fact, today: string): boolean {
  const ms = Date.parse(today) - Date.parse(f.checkedOn);
  return ms / 86_400_000 > STALE_AFTER_DAYS;
}

export function formatChecked(iso: string): string {
  const d = new Date(iso + "T00:00:00Z");
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
