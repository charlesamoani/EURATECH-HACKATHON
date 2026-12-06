/**
 * Everyday-life topics for Ask Cachet AI: health, housing, money, work, tax,
 * transport, family, emergencies and admin. Each topic is a short orientation
 * written by Cachet with no figure in it, the glossary terms and facts it leans
 * on, and the official page to read. Figures only ever come from facts.json.
 */
import { z } from "zod";
import topicsJson from "@content/topics.json";
import { stripAccents } from "../engine/fuzzy";
import { PLACE_CAT_IDS, type PlaceCat } from "../places/places";

export const TOPIC_CATS = ["admin", "health", "housing", "money", "work", "education", "tax", "transport", "family", "emergency", "everyday"] as const;
export type TopicCat = (typeof TOPIC_CATS)[number];

const NoFigure = z.string().min(20).max(700).regex(/^[^0-9]*$/, "A topic text may not contain a figure; put it in facts.json");

export const Topic = z
  .object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  category: z.enum(TOPIC_CATS),
  title: z.object({ en: z.string().min(2), fr: z.string().min(2) }),
  keys: z.array(z.string().min(2)).min(1),
  /** Orientation only: no digit, so no amount, date or deadline can hide here. One text per language. */
  text: z.object({ en: NoFigure, fr: NoFigure }),
  /** A task the person may add to their plan, by pressing a button. Only for a topic with an official page. */
  task: z.object({ en: z.string().min(5).max(80), fr: z.string().min(5).max(80) }).optional(),
  terms: z.array(z.string()).default([]),
  facts: z.array(z.string()).default([]),
  sourceUrl: z.string().regex(/^https:\/\//).optional(),
  sourceLabel: z.string().optional(),
  checkedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  placeCat: z.enum(PLACE_CAT_IDS as [PlaceCat, ...PlaceCat[]]).optional(),
  services: z.array(z.string()).default([]),
  })
  .refine((t) => !t.task || !!t.sourceUrl, "A topic task needs an official page");
export type Topic = z.infer<typeof Topic>;

export const topics: Topic[] = z.object({ topics: z.array(Topic) }).parse(topicsJson).topics;

const norm = (s: string) => stripAccents(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Topics whose key phrase appears in the question as whole words, longest match first. At most two. */
export function matchTopics(question: string, max = 2): Topic[] {
  const q = ` ${norm(question)} `;
  return topics
    .map((t) => ({ t, score: t.keys.map(norm).reduce((s, k) => (k && q.includes(` ${k} `) ? Math.max(s, k.length) : s), 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((x) => x.t);
}

export const topicById = (id: string) => topics.find((t) => t.id === id);
