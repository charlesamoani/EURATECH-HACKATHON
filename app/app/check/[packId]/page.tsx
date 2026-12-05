"use client";
import { Suspense, use, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Upload, FlaskConical, Sparkles, RefreshCw, ChevronDown, ExternalLink, Quote, Pencil, ShieldAlert, Loader2, CircleCheckBig } from "lucide-react";
import { packs, ruleMessages } from "@/lib/content";
import { evaluate, requiredSlots } from "@/lib/engine/evaluate";
import { samplesFor } from "@/lib/engine/cache";
import { useAppStore } from "@/store/useAppStore";
import { useT, useToday } from "@/store/hooks";
import { extractFile, extractSample, fetchRuntimeConfig, type UploadError } from "@/lib/upload";
import type { DocumentSlot, Extraction, Report, RuleResult } from "@/lib/contracts";
import { Pictogram } from "@/components/Pictogram";
import { StatusChip } from "@/components/Chips";
import { ConsentSheet } from "@/components/ConsentSheet";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatChecked } from "@/lib/facts";
import { MIN_CONFIDENCE } from "@/lib/engine/checks";

function ExtractionPreview({ slot, ex, onChange }: { slot: DocumentSlot; ex: Extraction; onChange: (e: Extraction) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const low = Object.entries(ex.fields).filter(([k, f]) => !ex.corrected.includes(k) && (f.confidence < MIN_CONFIDENCE || ex.unreadableFields.includes(k))).length;
  return (
    <div className="border-t border-brume">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-11 w-full items-center justify-between gap-2 px-4 text-sm font-semibold text-encre">
        <span className="inline-flex items-center gap-1.5">
          <Pencil size={14} aria-hidden /> {t("check.read")}
          {low > 0 && <span className="rounded-full bg-none-bg px-2 py-0.5 text-xs text-nuit">{low} ?</span>}
        </span>
        <ChevronDown size={16} className={cn("transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="anim-rise space-y-2 px-4 pb-4">
          {Object.entries(ex.fields).map(([k, f]) => {
            const weak = !ex.corrected.includes(k) && (f.confidence < MIN_CONFIDENCE || ex.unreadableFields.includes(k));
            return (
              <label key={k} className="block">
                <span className="flex items-center justify-between text-xs font-semibold text-graphite">
                  {k.replace(/_/g, " ")}
                  <span className={cn(weak ? "text-bad" : "text-none")}>{ex.corrected.includes(k) ? "corrected by you" : `${Math.round(f.confidence * 100)} / 100`}</span>
                </span>
                <input
                  value={f.value ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...ex,
                      fields: { ...ex.fields, [k]: { value: e.target.value || null, confidence: f.confidence } },
                      corrected: [...new Set([...ex.corrected, k])],
                      unreadableFields: ex.unreadableFields.filter((x) => x !== k),
                    })
                  }
                  className={cn("mt-1 h-10 w-full rounded-lg border-2 px-2.5 font-mono text-sm text-nuit outline-none focus:border-encre", weak ? "border-bad/40 bg-bad-bg/40" : "border-brume")}
                  aria-label={`${slot.label}: ${k.replace(/_/g, " ")}`}
                />
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

function EvidenceCompare({ r }: { r: RuleResult }) {
  if (!r.evidence.length) return null;
  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-2">
      {r.evidence.map((e, i) => (
        <div key={i} className="contents">
          <div className="rounded-lg border border-brume bg-papier px-3 py-2">
            <div className="text-xs font-semibold text-none">{e.label}</div>
            <div className="font-mono text-sm font-bold text-nuit">{e.value ?? "—"}</div>
          </div>
          {e.compareTo !== undefined && (
            <div className="rounded-lg border border-brume bg-papier px-3 py-2">
              <div className="flex justify-between text-xs font-semibold text-none">
                <span>{e.compareLabel}</span>
                {e.score !== undefined && <span>match {Math.round(e.score * 100)} / 100</span>}
              </div>
              <div className="font-mono text-sm font-bold text-nuit">{e.compareTo ?? "—"}</div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function ReportCard({ report, slots }: { report: Report; slots: DocumentSlot[] }) {
  const t = useT();
  const order = { RED: 0, GREY: 1, AMBER: 2, GREEN: 3 };
  const sorted = [...report.results].sort((a, b) => order[a.verdict] - order[b.verdict]);
  const ok = report.noBlockingIssues;
  return (
    <section aria-labelledby="report" className="space-y-4" aria-live="polite">
      <div className={cn("anim-rise flex items-start gap-4 rounded-2xl p-5 sm:p-6", ok ? "bg-ok-bg" : "bg-bad-bg")}>
        {ok ? <CircleCheckBig size={32} className="shrink-0 text-ok" aria-hidden /> : <ShieldAlert size={32} className="shrink-0 text-bad" aria-hidden />}
        <div>
          <h2 id="report" className={cn("font-display text-xl font-extrabold sm:text-2xl", ok ? "text-ok" : "text-bad")}>
            {ok ? t("check.banner.ok", { n: report.reviewCount }) : t("check.banner.bad", { red: report.counts.RED, grey: report.counts.GREY })}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {(["GREEN", "AMBER", "RED", "GREY"] as const).map((v) => (
              <span key={v} className="inline-flex items-center gap-1">
                <StatusChip verdict={v} />
                <span className="font-bold text-nuit">× {report.counts[v]}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <ul className="space-y-3">
        {sorted.map((r, i) => (
          <li
            key={r.ruleId}
            className={cn(
              "anim-rise rounded-[var(--radius-card)] border bg-white p-4 sm:p-5",
              r.verdict === "RED" ? "border-bad/30" : r.verdict === "GREY" ? "border-none/30" : r.verdict === "AMBER" ? "border-warn/30" : "border-brume",
            )}
            style={{ animationDelay: `${Math.min(i, 10) * 50}ms` }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <StatusChip verdict={r.verdict} />
              <span className="font-mono text-xs text-none">{r.ruleId}</span>
              <span className="text-xs font-semibold text-graphite">· {slots.find((s) => s.id === r.slot)?.label}</span>
              {r.toReverify && <span className="rounded-full bg-warn-bg px-2 py-0.5 text-xs font-bold text-warn">to re-verify</span>}
            </div>
            <h3 className="mt-2 font-display text-lg font-bold">{r.label}</h3>
            <p className="mt-1 text-graphite">{r.message}</p>
            {r.howToFix && r.verdict !== "GREEN" && (
              <p className="mt-2 rounded-lg bg-papier px-3 py-2 text-[15px] text-nuit">
                <span className="font-bold">{t("check.fix")}: </span>
                {r.howToFix}
              </p>
            )}
            {r.quote && (
              <p className="mt-2 flex gap-2 text-sm italic text-graphite">
                <Quote size={14} className="mt-0.5 shrink-0 text-encre" aria-hidden /> {r.quote}
              </p>
            )}
            {r.verdict !== "GREEN" && <EvidenceCompare r={r} />}
            <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-encre hover:underline">
              {new URL(r.sourceUrl).hostname} · {t("source.checked", { date: formatChecked(r.checkedOn) })} <ExternalLink size={11} aria-hidden />
            </a>
          </li>
        ))}
      </ul>

      <details className="rounded-[var(--radius-card)] border border-brume bg-white p-4">
        <summary className="cursor-pointer font-semibold text-nuit">{t("check.notchecked")}</summary>
        <ul className="mt-3 list-inside list-disc space-y-1 text-graphite">
          {report.notChecked.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </details>
    </section>
  );
}

function CheckInner({ packId }: { packId: string }) {
  const t = useT();
  const today = useToday();
  const params = useSearchParams();
  const slotFilter = params.get("slots")?.split(",").filter(Boolean);
  const pack = packs[packId];
  const profile = useAppStore((s) => s.profile)!;
  const patch = useAppStore((s) => s.patchProfile);
  const stored = useAppStore((s) => s.extractions[packId]);
  const extractions = useMemo(() => stored ?? {}, [stored]);
  const setExtraction = useAppStore((s) => s.setExtraction);
  const report = useAppStore((s) => s.reports[packId]);
  const setReport = useAppStore((s) => s.setReport);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tier, setTier] = useState<"free" | "paid">("free");
  const [consentFor, setConsentFor] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchRuntimeConfig().then((c) => setTier(c.tier)).catch(() => setTier("free"));
  }, []);

  if (!pack) return <p className="py-10 text-center text-graphite">Unknown check.</p>;
  if (profile.journey === "refugee-first-steps") return <p className="py-10 text-center text-graphite">{t("letter.refugee")}</p>;

  const slots = requiredSlots(pack, profile, slotFilter);
  const allSlots = pack.slots.filter((s) => !slotFilter || slotFilter.includes(s.id));

  async function loadSet(set: "first" | "fixed") {
    setErrors({});
    const entries = samplesFor(packId, set).filter((s) => slots.some((x) => x.id === s.slot));
    setBusy(Object.fromEntries(entries.map((e) => [e.slot, true])));
    await Promise.all(
      entries.map(async (e) => {
        try {
          const ex = await extractSample(e.fileName, pack.slots.find((s) => s.id === e.slot)!.docType);
          setExtraction(packId, e.slot, ex);
        } catch (err) {
          setErrors((x) => ({ ...x, [e.slot]: (err as UploadError).message }));
        } finally {
          setBusy((b) => ({ ...b, [e.slot]: false }));
        }
      }),
    );
    setStale(true);
  }

  async function upload(slot: DocumentSlot, file: File) {
    setBusy((b) => ({ ...b, [slot.id]: true }));
    setErrors((x) => ({ ...x, [slot.id]: "" }));
    try {
      const ex = await extractFile(file, slot.docType, !!profile.consentedToUploadsOn);
      setExtraction(packId, slot.id, ex);
      setStale(true);
    } catch (err) {
      setErrors((x) => ({ ...x, [slot.id]: (err as UploadError).message ?? "We could not read this file." }));
    } finally {
      setBusy((b) => ({ ...b, [slot.id]: false }));
    }
  }

  function pickFile(slotId: string) {
    if (!profile.consentedToUploadsOn) setConsentFor(slotId);
    else fileRefs.current[slotId]?.click();
  }

  function run() {
    const r = evaluate(pack, profile, extractions, today, ruleMessages, slotFilter);
    setReport(packId, r);
    setStale(false);
    setTimeout(() => reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  const loaded = slots.filter((s) => extractions[s.id]).length;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-encre">{t("check.title")}</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold sm:text-4xl">{pack.title}</h1>
        <p className="mt-2 max-w-2xl text-lg text-graphite">{t("check.sub")}</p>
      </header>

      {tier === "free" && (
        <div role="note" className="flex items-center gap-3 rounded-[var(--radius-card)] border border-warn/25 bg-warn-bg px-4 py-3 font-semibold text-warn">
          <FlaskConical size={20} aria-hidden /> {t("check.testmode")}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => loadSet("first")} className={buttonVariants({ variant: "secondary" })}>
          <Sparkles size={16} aria-hidden /> {t("check.useFirst")}
        </button>
        <button type="button" onClick={() => loadSet("fixed")} className={buttonVariants({ variant: "secondary" })}>
          <RefreshCw size={16} aria-hidden /> {t("check.useFixed")}
        </button>
      </div>

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {allSlots.map((slot) => {
          const required = slots.some((s) => s.id === slot.id);
          const ex = extractions[slot.id];
          const res = report?.results.filter((r) => r.slot === slot.id) ?? [];
          const worst = (["RED", "GREY", "AMBER", "GREEN"] as const).find((v) => res.some((r) => r.verdict === v));
          return (
            <li key={slot.id} className={cn("flex flex-col overflow-hidden rounded-[var(--radius-card)] border bg-white", required ? "border-brume" : "border-dashed border-brume opacity-60")}>
              <div className="relative flex items-start gap-3 p-4">
                <div className="relative shrink-0">
                  {ex?.fileName ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/samples/${ex.fileName}`} alt="" className="h-16 w-12 rounded border border-brume object-cover object-top" />
                  ) : (
                    <div className="grid h-16 w-12 place-items-center rounded border border-dashed border-brume bg-papier">
                      <Pictogram name={slot.icon} size={30} />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-[17px] font-bold leading-tight">{slot.label}</h2>
                  <p className="mt-0.5 truncate text-sm text-graphite">{ex?.fileName ?? (required ? slot.hint ?? t("check.missing") : t("check.optional"))}</p>
                  {worst && !stale && <StatusChip verdict={worst} className="mt-2" />}
                </div>
                {busy[slot.id] && <Loader2 size={20} className="absolute right-3 top-3 animate-spin text-encre" aria-label={t("check.reading")} />}
              </div>
              {errors[slot.id] && <p className="mx-4 mb-3 rounded-lg bg-none-bg px-3 py-2 text-sm text-nuit">{errors[slot.id]}</p>}
              {required && (
                <div className="mt-auto px-4 pb-4">
                  <input
                    ref={(el) => {
                      fileRefs.current[slot.id] = el;
                    }}
                    type="file"
                    accept="image/*,application/pdf"
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden="true"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) upload(slot, f);
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    disabled={tier === "free"}
                    onClick={() => pickFile(slot.id)}
                    className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "w-full")}
                    title={tier === "free" ? t("check.testmode") : undefined}
                  >
                    <Upload size={14} aria-hidden /> {ex ? t("check.replace") : t("check.upload")}
                  </button>
                </div>
              )}
              {ex && required && (
                <ExtractionPreview
                  slot={slot}
                  ex={ex}
                  onChange={(e) => {
                    setExtraction(packId, slot.id, e);
                    setStale(true);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>

      <div className="sticky bottom-20 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brume bg-white/95 p-3 pl-5 shadow-[0_20px_40px_-24px_rgba(14,16,51,.5)] backdrop-blur lg:bottom-4">
        <span className="font-semibold text-nuit">
          {loaded} / {slots.length}
        </span>
        <button type="button" onClick={run} className={buttonVariants({ size: "lg" })}>
          {t("check.run")}
        </button>
      </div>

      <div ref={reportRef} className="scroll-mt-24">
        {report && !stale && <ReportCard report={report} slots={pack.slots} />}
      </div>

      <p className="text-sm text-none">
        <Link href={`/app/step/${pack.stepId}`} className="font-semibold text-encre hover:underline">
          ← {t("nav.path")}
        </Link>
      </p>

      {consentFor && (
        <ConsentSheet
          onClose={() => setConsentFor(null)}
          onSamples={() => {
            setConsentFor(null);
            loadSet("first");
          }}
          onAccept={() => {
            patch({ consentedToUploadsOn: today });
            const id = consentFor;
            setConsentFor(null);
            setTimeout(() => fileRefs.current[id]?.click(), 50);
          }}
        />
      )}
    </div>
  );
}

export default function CheckPage({ params }: { params: Promise<{ packId: string }> }) {
  const { packId } = use(params);
  return (
    <Suspense>
      <CheckInner packId={packId} />
    </Suspense>
  );
}
