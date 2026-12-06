"use client";
import { useAppStore } from "@/store/useAppStore";
import { useToday } from "@/store/hooks";
import { workPlanner } from "@/lib/journey/workPlanner";
import { facts } from "@/lib/content";
import { formatDate } from "@/lib/journey/dates";
import { cn } from "@/lib/cn";
import { HandOffBlock } from "./HandOffBlock";
import { CalendarClock, CircleCheck, Hourglass, Users } from "lucide-react";

/** Student-to-work planner. Rules only; never a decision or a probability. */
export function WorkPlannerCard() {
  const profile = useAppStore((s) => s.profile)!;
  const patch = useAppStore((s) => s.patchProfile);
  const today = useToday();
  const r = workPlanner(
    { diplomaLevel: profile.diplomaLevel, diplomaDate: profile.diplomaDate, permitExpiry: profile.permitExpiry, nationality: profile.nationality, today },
    facts,
  );
  const look = {
    may_qualify: { label: "You may qualify", cls: "bg-ok-bg text-ok", Icon: CircleCheck },
    not_yet: { label: "Not yet", cls: "bg-warn-bg text-warn", Icon: Hourglass },
    talk_to_a_person: { label: "Talk to a person", cls: "bg-none-bg text-nuit", Icon: Users },
  }[r.outcome];

  return (
    <section aria-labelledby="wp" className="mx-auto max-w-xl overflow-hidden rounded-[var(--radius-card)] border border-brume bg-white">
      <div className="p-5 sm:p-6">
        <h2 id="wp" className="font-display text-2xl font-bold">
          Your dates
        </h2>
        <p className="mt-1 text-graphite">A comparison with the published conditions. It is not a decision.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="font-semibold text-nuit">Diploma type</span>
            <select
              value={profile.diplomaLevel ?? ""}
              onChange={(e) => patch({ diplomaLevel: (e.target.value || undefined) as typeof profile.diplomaLevel })}
              className="mt-1.5 h-12 w-full rounded-[var(--radius-btn)] border-2 border-brume bg-white px-3 text-nuit focus:border-encre"
            >
              <option value="">Choose…</option>
              <option value="master_equiv">Master-level (Master, MSc, Mastère Spécialisé)</option>
              <option value="licence_pro">Licence professionnelle</option>
              <option value="other">Something else</option>
            </select>
          </label>
          <label className="block">
            <span className="font-semibold text-nuit">Diploma date</span>
            <input
              type="date"
              value={profile.diplomaDate ?? ""}
              onChange={(e) => patch({ diplomaDate: e.target.value || undefined })}
              className="mt-1.5 h-12 w-full rounded-[var(--radius-btn)] border-2 border-brume px-3 text-nuit focus:border-encre"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="font-semibold text-nuit">Student permit end date</span>
            <input
              type="date"
              value={profile.permitExpiry ?? ""}
              onChange={(e) => patch({ permitExpiry: e.target.value || undefined })}
              className="mt-1.5 h-12 w-full rounded-[var(--radius-btn)] border-2 border-brume px-3 text-nuit focus:border-encre"
            />
          </label>
        </div>
      </div>
      <div className="border-t border-brume bg-papier/70 p-5 sm:p-6" aria-live="polite">
        <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-bold", look.cls)}>
          <look.Icon size={18} aria-hidden /> {look.label}
        </span>
        <ul className="mt-3 list-inside list-disc space-y-1 text-graphite">
          {r.reasons.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        {r.dates.length > 0 && (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {r.dates.map((d) => (
              <li key={d.label} className="flex items-center gap-3 rounded-lg bg-white p-3">
                <CalendarClock size={20} className="text-encre" aria-hidden />
                <span>
                  <span className="block text-sm text-graphite">{d.label}</span>
                  <span className="font-display text-lg font-bold text-nuit">{formatDate(d.date)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 font-semibold text-nuit">{r.advice}</p>
      </div>
      {r.outcome === "talk_to_a_person" && (
        <div className="p-4">
          <HandOffBlock compact />
        </div>
      )}
    </section>
  );
}
