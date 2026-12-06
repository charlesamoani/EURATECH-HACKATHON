"use client";
import { useMemo, useSyncExternalStore } from "react";
import { useAppStore } from "./useAppStore";
import { facts, journeys, playbooks } from "@/lib/content";
import { replan } from "@/lib/replan";
import { plan } from "@/lib/journey/plan";
import { todayISO } from "@/lib/journey/dates";
import { translate, type I18nKey } from "@/i18n";
import type { Copy, Language, PlanStep, UiMode } from "@/lib/contracts";
import { resolveText } from "@/lib/facts";
import { taskStep } from "@/lib/assistant/tasks";

/** True once the persisted store has rehydrated on the client. */
export function useHydrated(): boolean {
  // The server snapshot is false, so the hydration render never sees the
  // persisted profile; React re-renders once the store has rehydrated.
  return useSyncExternalStore(
    (cb) => useAppStore.persist.onFinishHydration(cb),
    () => useAppStore.persist.hasHydrated(),
    () => false,
  );
}

/** Today's date. Overridable with ?today=YYYY-MM-DD for rehearsals. */
let todayOverride: string | null = null;
export function setTodayOverride(v: string | null) {
  todayOverride = v;
}
export function useToday(): string {
  return useSyncExternalStore(
    () => () => {},
    () => todayOverride ?? todayISO(),
    () => "2026-12-05",
  );
}

export function useLang(): Language {
  return useAppStore((s) => s.profile?.language ?? "en");
}

export function useT() {
  const lang = useLang();
  return (key: I18nKey, vars?: Record<string, string | number>) => translate(lang, key, vars);
}

export function useMode(): UiMode {
  return useAppStore((s) => s.profile?.uiMode ?? "standard");
}

/** Fallback chain: expert -> standard -> guided. */
export function pickCopy(c: Copy, mode: UiMode): string {
  const raw = mode === "expert" ? c.expert ?? c.standard : mode === "standard" ? c.standard : c.guided;
  return resolveText(raw);
}
export function pickList<T>(how: { guided: T[]; standard: T[]; expert?: T[] }, mode: UiMode): T[] {
  return mode === "expert" ? how.expert ?? how.standard : mode === "standard" ? how.standard : how.guided;
}

export function usePlan(): PlanStep[] {
  const profile = useAppStore((s) => s.profile);
  const statuses = useAppStore((s) => s.statuses);
  const requested = useAppStore((s) => s.requested);
  const letterSteps = useAppStore((s) => s.letterSteps);
  const issues = useAppStore((s) => s.issues);
  const addedTasks = useAppStore((s) => s.addedTasks);
  const version = useAppStore((s) => s.planVersion);
  const today = useToday();
  return useMemo(() => {
    if (!profile) return [];
    const base = plan(profile, journeys, facts, today, { statuses, requested });
    const fromLetters: PlanStep[] = letterSteps.map((l) => {
      const status = statuses[l.id] ?? "todo";
      const left = l.dueDate ? Math.round((Date.parse(l.dueDate) - Date.parse(today)) / 86_400_000) : undefined;
      return {
        id: l.id,
        journey: profile.journey,
        phase: "first_month",
        icon: "mail",
        title: { guided: l.title, standard: l.title, expert: l.title },
        why: { guided: l.result.analysis.summary, standard: l.result.analysis.summary },
        how: { guided: l.result.analysis.actions.slice(0, 3).length ? l.result.analysis.actions.slice(0, 3) : ["Read the letter"], standard: l.result.analysis.actions.length ? l.result.analysis.actions : ["Read the letter"] },
        where: { label: l.result.analysis.sender, kind: "post" },
        bring: l.result.analysis.requestedDocuments.map((d) => ({ label: d.label, docType: d.docType })),
        facts: [],
        words: [],
        status,
        dueDate: l.dueDate,
        urgency: status === "done" || left === undefined ? "none" : left < 0 ? "overdue" : left <= 14 ? "soon" : "none",
        needsFirst: [],
        factsToShow: [],
        origin: "letter",
      } satisfies PlanStep;
    });
    // Tasks the person added from Ask Cachet AI, built from the topic registry.
    const fromAsk = (addedTasks ?? []).map((a) => taskStep(a, profile.journey, profile.language, statuses[a.id] ?? "todo")).filter((s): s is PlanStep => !!s);
    return replan({ steps: [...base, ...fromLetters, ...fromAsk], issues: issues ?? [], playbooks, profile, facts, statuses });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, statuses, requested, letterSteps, issues, addedTasks, version, today]);
}
