"use client";
import { X } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useT } from "@/store/hooks";
import { Chip } from "@/components/ui/Chip";

function Q({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <fieldset aria-labelledby={id}>
      <legend id={id} className="font-semibold text-ink">
        {label}
      </legend>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/** A few optional questions that sharpen the plan. Each answer only explains or reorders; it never adds a requirement. */
export function ProfilingCard() {
  const t = useT();
  const profile = useAppStore((s) => s.profile)!;
  const patch = useAppStore((s) => s.patchProfile);
  const dismiss = useAppStore((s) => s.dismissProfiling);
  const dismissed = useAppStore((s) => s.profilingDismissed);
  if (dismissed || profile.journey !== "student-arrival") return null;
  if (profile.housing && profile.isMeansTestedScholar !== undefined && profile.resources && profile.frenchLevel) return null;

  return (
    <section aria-labelledby="pp" className="rounded-md border border-rule bg-sheet p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 id="pp" className="text-[24px]">
          {t("today.profile.title")}
        </h2>
        <button type="button" onClick={dismiss} className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-sm px-2 text-[15px] font-semibold text-ink-mute hover:text-ink">
          <X size={16} aria-hidden /> {t("today.profile.dismiss")}
        </button>
      </div>
      <div className="mt-4 space-y-5">
        <Q id="pp-h" label={t("today.housing")}>
          {(["tenant", "crous", "hosted"] as const).map((h) => (
            <Chip key={h} pressed={profile.housing === h} onClick={() => patch({ housing: h })}>
              {t(`today.housing.${h}`)}
            </Chip>
          ))}
        </Q>
        <Q id="pp-s" label={t("today.scholar")}>
          <Chip pressed={profile.isMeansTestedScholar === true} onClick={() => patch({ isMeansTestedScholar: true })}>
            {t("today.yes")}
          </Chip>
          <Chip pressed={profile.isMeansTestedScholar === false} onClick={() => patch({ isMeansTestedScholar: false })}>
            {t("today.no")}
          </Chip>
          <Chip onClick={() => patch({ isMeansTestedScholar: undefined })}>{t("today.dontknow")}</Chip>
        </Q>
        <Q id="pp-f" label={t("today.french")}>
          {(["beginner", "intermediate", "fluent"] as const).map((f) => (
            <Chip key={f} pressed={profile.frenchLevel === f} onClick={() => patch({ frenchLevel: f })}>
              {t(`today.french.${f}`)}
            </Chip>
          ))}
        </Q>
        <Q id="pp-r" label={t("today.resources")}>
          {(["scholarship", "job", "sponsor", "own_funds"] as const).map((r) => (
            <Chip key={r} pressed={profile.resources === r} onClick={() => patch({ resources: r })}>
              {t(`today.res.${r}`)}
            </Chip>
          ))}
        </Q>
      </div>
    </section>
  );
}
