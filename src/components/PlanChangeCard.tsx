"use client";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { pickCopy, useMode, useT } from "@/store/hooks";
import { allSteps } from "@/lib/content";
import { formatDate } from "@/lib/journey/dates";

/** Says what a profile change did to the plan: steps added, removed, dates moved. */
export function PlanChangeCard() {
  const t = useT();
  const mode = useMode();
  const change = useAppStore((s) => s.lastChange);
  const dismiss = useAppStore((s) => s.dismissChange);
  if (!change) return null;
  const titleOf = (id: string) => {
    const s = allSteps().find((x) => x.id === id);
    return s ? pickCopy(s.title, mode) : id;
  };
  const date = (d?: string) => (d ? formatDate(d) : t("change.nodate"));
  const nothing = !change.added.length && !change.removed.length && !change.moved.length;
  return (
    <section aria-labelledby="change-title" role="status" className="rounded-[var(--radius-card)] border border-encre/30 bg-white p-5">
      <h2 id="change-title" className="flex items-center gap-2 font-display text-xl font-bold">
        <RefreshCw size={18} className="text-encre" aria-hidden /> {t("change.title")}
      </h2>
      <p className="mt-1 text-graphite">{t("change.because", { fields: change.fields.map((f) => t(`field.${f}`)).join(", ") })}</p>
      {nothing && <p className="mt-2 text-nuit">{t("change.none")}</p>}
      {change.added.length > 0 && (
        <div className="mt-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-ok">{t("change.added")}</h3>
          <ul className="mt-1 space-y-1">
            {change.added.map((id) => (
              <li key={id}>
                <Link href={`/app/step/${id}`} className="font-semibold text-encre hover:underline">
                  {titleOf(id)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {change.removed.length > 0 && (
        <div className="mt-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-none">{t("change.removed")}</h3>
          <ul className="mt-1 space-y-1 text-graphite">
            {change.removed.map((id) => (
              <li key={id}>{titleOf(id)}</li>
            ))}
          </ul>
        </div>
      )}
      {change.moved.length > 0 && (
        <div className="mt-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-warn">{t("change.moved")}</h3>
          <ul className="mt-1 space-y-1">
            {change.moved.map((m) => (
              <li key={m.id} className="text-nuit">
                <span className="font-semibold">{titleOf(m.id)}</span>: {date(m.from)} → {date(m.to)}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3 text-sm text-none">{t("change.rule")}</p>
      <button type="button" onClick={dismiss} className="mt-3 min-h-10 rounded-lg px-3 font-semibold text-encre hover:bg-papier">
        {t("change.ok")}
      </button>
    </section>
  );
}

/** Counts of steps per status, so the plan reads at a glance. */
export function StatusSummary({ statuses }: { statuses: string[] }) {
  const t = useT();
  const order = ["todo", "in_progress", "needs_review", "blocked", "checked", "done"] as const;
  const counts = order.map((s) => [s, statuses.filter((x) => x === s).length] as const).filter(([, n]) => n > 0);
  return (
    <section aria-label={t("task.status.summary")} className="flex flex-wrap gap-2">
      {counts.map(([s, n]) => (
        <span key={s} className="inline-flex items-center gap-1.5 rounded-full border border-brume bg-white px-3 py-1 text-sm font-semibold text-nuit">
          {t(`task.status.${s}`)} <span className="text-encre">{n}</span>
        </span>
      ))}
    </section>
  );
}
