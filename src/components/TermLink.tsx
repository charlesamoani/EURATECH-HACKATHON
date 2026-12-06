"use client";
/**
 * Glossary terms inside step copy. LinkedText turns known French terms into
 * small buttons; tapping one opens a popover with the plain meaning, an example
 * line and the closest name in the person's country. Matching is done by
 * src/lib/words/linkify.ts (pure). The popover is portalled to <body> so a card
 * with overflow-hidden never clips it, and the trigger stays valid inside <p>.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { countryPacks, glossary } from "@/lib/content";
import { linkify, type Segment } from "@/lib/words/linkify";
import { lookup } from "@/lib/words/lookup";
import { countryName } from "@/lib/countries";
import { useAppStore } from "@/store/useAppStore";
import { pickCopy, useMode, useT } from "@/store/hooks";
import { StampChip } from "./Chips";
import { cn } from "@/lib/cn";
import type { GlossaryTerm } from "@/lib/contracts";

/**
 * Link several texts of one step together, so each term is linked once per step.
 * Pure: a fresh set on every call (React may render a component twice).
 */
export function linkAll(texts: string[]): Segment[][] {
  const seen = new Set<string>();
  return texts.map((x) => linkify(x, glossary, seen));
}

/** Text with glossary terms linked: pass `text`, or `segs` from linkAll. */
export function LinkedText({ text, segs }: { text?: string; segs?: Segment[] }) {
  const parts = segs ?? linkify(text ?? "", glossary);
  return (
    <>
      {parts.map((s, i) => (s.termId ? <TermLink key={i} termId={s.termId} text={s.text} /> : <span key={i}>{s.text}</span>))}
    </>
  );
}

type Pos = { top?: number; bottom?: number; left: number; width: number };

export function TermLink({ termId, text }: { termId: string; text: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Pos | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const id = useId();
  const term = glossary.find((g) => g.id === termId);

  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.min(340, window.innerWidth - 24);
    const left = Math.max(12, Math.min(r.left, window.innerWidth - width - 12));
    const above = r.bottom + 260 > window.innerHeight && r.top > 280;
    setPos(above ? { bottom: window.innerHeight - r.top + 8, left, width } : { top: r.bottom + 8, left, width });
  }, []);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const close = (focusBack: boolean) => {
      setOpen(false);
      if (focusBack) btn.current?.focus();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close(true);
    const onDown = (e: PointerEvent) => {
      const n = e.target as Node;
      if (!pop.current?.contains(n) && !btn.current?.contains(n)) close(false);
    };
    const onMove = () => place();
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open, place]);

  if (!term) return <>{text}</>;
  return (
    <>
      <button
        ref={btn}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={t("words.explainterm", { term: text })}
        data-testid="term-link"
        data-term={termId}
        className="inline rounded-sm px-0.5 font-[inherit] text-[inherit] underline decoration-encre decoration-dotted decoration-2 underline-offset-4 hover:bg-brume/70 focus-visible:outline-2 focus-visible:outline-encre"
      >
        {text}
      </button>
      {open &&
        pos &&
        createPortal(
          <div
            ref={pop}
            id={id}
            role="dialog"
            aria-label={term.fr}
            data-testid="term-popover"
            style={{ position: "fixed", top: pos.top, bottom: pos.bottom, left: pos.left, width: pos.width }}
            className="anim-rise z-50 rounded-[var(--radius-card)] border border-brume bg-white p-4 text-left text-graphite shadow-[0_16px_40px_-16px_rgba(14,16,51,.45)]"
          >
            <TermCard termId={termId} onClose={() => setOpen(false)} />
          </div>,
          document.body,
        )}
    </>
  );
}

function TermCard({ termId, onClose }: { termId: string; onClose: () => void }) {
  const t = useT();
  const mode = useMode();
  const country = useAppStore((s) => s.profile?.nationality ?? "");
  const lang = useAppStore((s) => s.profile?.language ?? "en");
  const term = glossary.find((g) => g.id === termId)!;
  const res = lookup(term.fr, country, glossary, countryPacks);
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <StampChip className="text-lg">{term.fr}</StampChip>
        <button type="button" onClick={onClose} className="-m-2 grid size-9 shrink-0 place-items-center rounded-full hover:bg-papier" aria-label={t("words.close")}>
          <X size={16} aria-hidden />
        </button>
      </div>
      <p className="mt-3 text-[15px] text-nuit">{pickCopy(term.plain, mode)}</p>
      <TermExample term={term} className="mt-3 text-[14px]" />
      <p className={cn("mt-3 text-[14px]", res.kind === "equivalent" || res.kind === "related" ? "text-nuit" : "text-graphite")} data-testid="term-country">
        {res.kind === "equivalent" || res.kind === "related" ? (
          <>
            {res.kind === "related"
              ? t("words.closest.via", { country: countryName(country, lang), term: res.via.fr })
              : t("words.closest", { country: countryName(country, lang) })}
            :{" "}
            <span className="font-semibold">
              <span className="highlight">{res.equivalent.local}</span>
            </span>
          </>
        ) : (
          t("words.noeq", { country: countryName(country, lang) })
        )}
      </p>
      <Link href={`/app/words?q=${encodeURIComponent(term.fr)}`} className="mt-2 inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-encre hover:underline" onClick={onClose}>
        {t("words.more")} <ArrowRight size={14} aria-hidden />
      </Link>
    </>
  );
}

/** The example line from a letter or form, and what it means. */
export function TermExample({ term, className }: { term: GlossaryTerm; className?: string }) {
  const t = useT();
  return (
    <div className={cn("rounded-lg bg-papier px-3 py-2", className)} data-testid="term-example">
      <p className="text-[12px] font-bold uppercase tracking-wide text-none">{t("words.example")}</p>
      <p lang="fr" className="mt-0.5 italic text-nuit">
        {term.example.fr}
      </p>
      <p className="mt-0.5 text-graphite">{term.example.en}</p>
    </div>
  );
}
