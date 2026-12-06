"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X, ArrowRight } from "lucide-react";
import { countryPacks, glossary } from "@/lib/content";
import { lookup } from "@/lib/words/lookup";
import { useAppStore } from "@/store/useAppStore";
import { pickCopy, useMode, useT } from "@/store/hooks";
import { countryName } from "@/lib/countries";
import { EqStatusChip, StampChip } from "./Chips";
import { cn } from "@/lib/cn";
import { TermExample } from "./TermLink";

/** The French term as a stamped chip; tap for the Words sheet (guided) or hover/focus tooltip (standard). */
export function WordChip({ termId, className }: { termId: string; className?: string }) {
  const term = glossary.find((g) => g.id === termId);
  const [open, setOpen] = useState(false);
  if (!term) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn("inline-flex min-h-9 items-center rounded-lg px-1 hover:bg-brume/70", className)}
        aria-haspopup="dialog"
      >
        <StampChip>{term.fr}</StampChip>
      </button>
      {open && <WordSheet termId={termId} onClose={() => setOpen(false)} />}
    </>
  );
}

export function WordSheet({ termId, onClose }: { termId: string; onClose: () => void }) {
  const t = useT();
  const mode = useMode();
  const country = useAppStore((s) => s.profile?.nationality ?? "");
  const lang = useAppStore((s) => s.profile?.language ?? "en");
  const ref = useRef<HTMLDialogElement>(null);
  const term = glossary.find((g) => g.id === termId)!;
  const res = lookup(term.fr, country, glossary, countryPacks);

  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-0 mt-auto w-full max-w-none rounded-t-2xl bg-white p-0 text-graphite backdrop:bg-nuit/50 sm:m-auto sm:max-w-lg sm:rounded-2xl"
      aria-labelledby="word-title"
    >
      <div className="anim-rise p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id="word-title" className="sr-only">
            {term.fr}
          </h2>
          <StampChip className="anim-stamp text-2xl">{term.fr}</StampChip>
          <button type="button" onClick={onClose} className="grid size-11 place-items-center rounded-full hover:bg-papier" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <p className="mt-5 text-lg text-nuit">{pickCopy(term.plain, mode)}</p>
        <TermExample term={term} className="mt-4 text-[15px]" />
        {(res.kind === "equivalent" || res.kind === "related") && (
          <div className="mt-5 rounded-[var(--radius-card)] bg-papier p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-graphite">
                {res.kind === "related"
                  ? t("words.closest.via", { country: countryName(country, lang), term: res.via.fr })
                  : t("words.closest", { country: countryName(country, lang) })}
              </span>
              <EqStatusChip status={res.equivalent.status} />
            </div>
            <p className="mt-1 font-display text-xl font-bold">
              <span className="highlight">{res.equivalent.local}</span>
            </p>
            <p className="mt-2 text-sm text-none">{t("step.closest")}</p>
          </div>
        )}
        {res.kind === "glossary" && (
          <div className="mt-5 rounded-[var(--radius-card)] bg-papier p-4 text-graphite">
            <p>{t("words.noeq", { country: countryName(country, lang) })}</p>
            {res.note && <p className="mt-1 text-sm">{res.note}</p>}
          </div>
        )}
        <Link href={`/app/words?q=${encodeURIComponent(term.fr)}`} className="mt-5 inline-flex min-h-11 items-center gap-1 font-semibold text-encre hover:underline" onClick={onClose}>
          {t("nav.words")} <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </dialog>
  );
}
