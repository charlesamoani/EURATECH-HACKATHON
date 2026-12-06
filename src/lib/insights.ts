/**
 * "Cachet noticed": recommendations derived from the profile, the plan and the
 * country rules. Deterministic. Each one says why it appears and links to an
 * action. No figures: amounts and dates stay in facts.json and the steps.
 */
import type { I18nKey } from "@/i18n";
import type { PictogramName, PlanStep, Profile } from "./contracts";
import { civilDocsInFrench } from "./countryDocs";

export type Insight = {
  id: string;
  tone: "detour" | "warn" | "good" | "info";
  icon: PictogramName;
  title: I18nKey;
  body: I18nKey;
  /** Step ids whose titles fill {step}, {first}, {dep}. */
  vars: Record<string, string | number | { stepId: string }>;
  href?: string;
};

export function insights(steps: PlanStep[], profile: Profile, opts: { hasWordsPack: boolean }): Insight[] {
  const out: Insight[] = [];
  const byId = new Map(steps.map((s) => [s.id, s]));
  const open = (s: PlanStep) => s.status !== "done";

  // 1. Detours: a paused step and the first thing to do.
  for (const s of steps.filter((x) => x.pausedBy && open(x))) {
    const detour = steps.filter((d) => d.recoveryFor?.issueId === s.pausedBy && open(d));
    if (!detour.length) continue;
    out.push({
      id: `paused-${s.id}`,
      tone: "detour",
      icon: s.icon,
      title: "insight.paused.t",
      body: "insight.paused.d",
      vars: { step: { stepId: s.id }, n: detour.length, first: { stepId: detour[0].id } },
      href: `/app/step/${detour[0].id}`,
    });
  }

  // 2. Overdue steps (one).
  const late = steps.find((s) => s.urgency === "overdue" && open(s) && !s.pausedBy && s.origin !== "recovery");
  if (late)
    out.push({ id: `late-${late.id}`, tone: "warn", icon: "clock", title: "insight.overdue.t", body: "insight.overdue.d", vars: { step: { stepId: late.id } }, href: `/app/step/${late.id}` });

  // 3. Country rules for civil documents.
  const inFrench = civilDocsInFrench(profile.nationality);
  const birth = byId.get("s03-birth");
  if (inFrench === true && birth)
    out.push({ id: "french-docs", tone: "good", icon: "document", title: "insight.frenchDocs.t", body: "insight.frenchDocs.d", vars: { country: profile.nationality }, href: `/app/step/${birth.id}` });
  const tr = byId.get("s03t-translate");
  if (inFrench === false && tr && open(tr))
    out.push({ id: "translate", tone: "info", icon: "document", title: "insight.translate.t", body: "insight.translate.d", vars: { country: profile.nationality }, href: `/app/step/${tr.id}` });

  // 4. A step that just opened: all its dependencies done, at least one of them.
  const unlocked = steps.find(
    (s) => s.status === "todo" && !s.pausedBy && s.origin !== "recovery" && (s.dependsOn ?? []).length > 0 && s.needsFirst.length === 0 && (s.dependsOn ?? []).some((d) => byId.get(d)?.status === "done"),
  );
  if (unlocked) {
    const dep = (unlocked.dependsOn ?? []).find((d) => byId.get(d)?.status === "done")!;
    out.push({ id: `open-${unlocked.id}`, tone: "good", icon: unlocked.icon, title: "insight.unlocked.t", body: "insight.unlocked.d", vars: { step: { stepId: unlocked.id }, dep: { stepId: dep } }, href: `/app/step/${unlocked.id}` });
  }

  // 5. Renewal: the window is close or open.
  const renew = steps.find((s) => s.packId && open(s) && (s.urgency === "soon" || s.urgency === "hard_soon"));
  if (renew) out.push({ id: "renewal", tone: "warn", icon: "stamp", title: "insight.renewal.t", body: "insight.renewal.d", vars: {}, href: `/app/check/${renew.packId}` });

  // 6. Words pack for the person's country.
  if (opts.hasWordsPack && out.length < 3)
    out.push({ id: "words", tone: "info", icon: "people", title: "insight.words.t", body: "insight.words.d", vars: { country: profile.nationality }, href: "/app/words" });

  return out.slice(0, 4);
}
