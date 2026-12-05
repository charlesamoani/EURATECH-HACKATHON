"use client";
/**
 * The only client state. Persisted to localStorage on this device.
 * No accounts, no server copy. Export, import and erase are here.
 */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { z } from "zod";
import {
  Extraction,
  Issue,
  LetterResult,
  Profile,
  Report,
  StepStatus,
  type Language,
  type UiMode,
} from "@/lib/contracts";
import { AMA_PROFILE, AMA_STATUSES } from "@/lib/sample";
import { packs } from "@/lib/content";

export const LetterStep = z.object({
  id: z.string(),
  title: z.string(),
  dueDate: z.string().optional(),
  stop: z.boolean(),
  createdOn: z.string(),
  result: LetterResult,
});
export type LetterStep = z.infer<typeof LetterStep>;

const Persisted = z.object({
  version: z.literal(1),
  profile: Profile.nullable(),
  statuses: z.record(z.string(), StepStatus),
  requested: z.array(z.string()),
  extractions: z.record(z.string(), z.record(z.string(), Extraction)),
  reports: z.record(z.string(), Report),
  letterSteps: z.array(LetterStep),
  recentWords: z.array(z.string()),
  profilingDismissed: z.boolean(),
  /** Days (YYYY-MM-DD) the app was opened, for the streak. Last 60 only. */
  visitDays: z.array(z.string()).default([]),
  /** Problems the person reported. They reroute the plan. Device only. */
  issues: z.array(Issue).default([]),
});
type Persisted = z.infer<typeof Persisted>;

type Actions = {
  setProfile: (p: Profile) => void;
  patchProfile: (p: Partial<Profile>) => void;
  regeneratePlan: () => void;
  setStepStatus: (id: string, s: StepStatus) => void;
  requestStep: (id: string) => void;
  setExtraction: (packId: string, slot: string, e: Extraction | undefined) => void;
  setReport: (packId: string, r: Report) => void;
  addLetterStep: (l: LetterStep) => void;
  addRecentWord: (w: string) => void;
  dismissProfiling: () => void;
  markVisit: (day: string) => void;
  addIssue: (i: Issue) => void;
  removeIssue: (id: string) => void;
  exportJson: () => string;
  importJson: (json: string) => boolean;
  eraseAll: () => void;
  loadSample: () => void;
  setMode: (m: UiMode) => void;
  setLanguage: (l: Language) => void;
};

export type AppState = Persisted & { planVersion: number } & Actions;

const empty: Persisted = {
  version: 1,
  profile: null,
  statuses: {},
  requested: [],
  extractions: {},
  reports: {},
  letterSteps: [],
  recentWords: [],
  profilingDismissed: false,
  visitDays: [],
  issues: [],
};

const pick = (s: AppState): Persisted => ({
  version: 1,
  profile: s.profile,
  statuses: s.statuses,
  requested: s.requested,
  extractions: s.extractions,
  reports: s.reports,
  letterSteps: s.letterSteps,
  recentWords: s.recentWords,
  profilingDismissed: s.profilingDismissed,
  visitDays: s.visitDays,
  issues: s.issues,
});

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...empty,
      planVersion: 0,
      setProfile: (profile) => set({ profile, planVersion: get().planVersion + 1 }),
      patchProfile: (p) => {
        const cur = get().profile;
        if (cur) set({ profile: { ...cur, ...p }, planVersion: get().planVersion + 1 });
      },
      regeneratePlan: () => set({ planVersion: get().planVersion + 1 }),
      setStepStatus: (id, s) => set({ statuses: { ...get().statuses, [id]: s } }),
      requestStep: (id) => set({ requested: [...new Set([...get().requested, id])] }),
      setExtraction: (packId, slot, e) => {
        const cur = { ...(get().extractions[packId] ?? {}) };
        if (e) cur[slot] = e;
        else delete cur[slot];
        set({ extractions: { ...get().extractions, [packId]: cur } });
      },
      setReport: (packId, r) => {
        const stepId = packs[packId]?.stepId;
        const statuses = { ...get().statuses };
        if (stepId && statuses[stepId] !== "done") statuses[stepId] = r.noBlockingIssues ? "checked" : "in_progress";
        set({ reports: { ...get().reports, [packId]: r }, statuses });
      },
      addLetterStep: (l) => set({ letterSteps: [...get().letterSteps.filter((x) => x.id !== l.id), l] }),
      addRecentWord: (w) => set({ recentWords: [w, ...get().recentWords.filter((x) => x !== w)].slice(0, 8) }),
      dismissProfiling: () => set({ profilingDismissed: true }),
      markVisit: (day) => {
        const cur = get().visitDays ?? [];
        if (cur.includes(day)) return;
        set({ visitDays: [...cur, day].sort().slice(-60) });
      },
      addIssue: (i) => set({ issues: [...(get().issues ?? []).filter((x) => x.id !== i.id), i] }),
      removeIssue: (id) => {
        const statuses = Object.fromEntries(Object.entries(get().statuses).filter(([k]) => !k.startsWith(`fix-${id}-`)));
        set({ issues: (get().issues ?? []).filter((x) => x.id !== id), statuses });
      },
      exportJson: () => JSON.stringify({ app: "cachet", ...pick(get()) }, null, 2),
      importJson: (json) => {
        try {
          const parsed = Persisted.safeParse(JSON.parse(json));
          if (!parsed.success) return false;
          set({ ...parsed.data, planVersion: get().planVersion + 1 });
          return true;
        } catch {
          return false;
        }
      },
      eraseAll: () => {
        set({ ...empty, planVersion: get().planVersion + 1 });
        try {
          localStorage.removeItem("cachet");
          localStorage.removeItem("cachet-onboarding");
        } catch {
          /* storage unavailable */
        }
      },
      loadSample: () =>
        set({
          ...empty,
          profile: { ...AMA_PROFILE, language: get().profile?.language ?? "en" },
          statuses: { ...AMA_STATUSES },
          profilingDismissed: true,
          planVersion: get().planVersion + 1,
        }),
      setMode: (uiMode) => get().patchProfile({ uiMode }),
      setLanguage: (language) => get().patchProfile({ language }),
    }),
    {
      name: "cachet",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => pick(s),
      version: 1,
    },
  ),
);
