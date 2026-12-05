"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useT } from "@/store/hooks";

/** A paper sheet on the desk: white, bordered, with two paper layers behind it. */
export function Sheet({ children, className, stacked = true, as: As = "div", ...rest }: { children: ReactNode; className?: string; stacked?: boolean; as?: "div" | "section" | "article" } & Record<string, unknown>) {
  return (
    <As className={cn(stacked && "paper-stack", "rounded-md border border-rule bg-sheet shadow-sheet", className)} {...rest}>
      {children}
    </As>
  );
}

/** A modal sheet that rises from the bottom on mobile and sits centred on wide screens. */
export function SheetDialog({ open, onClose, title, children, tone = "default" }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; tone?: "default" | "bad" }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="sheet-title"
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-md bg-sheet p-0 text-ink-soft backdrop:bg-ink/60 sm:m-auto sm:max-w-lg sm:rounded-md"
    >
      <div className={cn("anim-rise border-t-8 p-6", tone === "bad" ? "border-bad" : "border-encre")}>
        <div className="flex items-start justify-between gap-4">
          <h2 id="sheet-title" className="text-[28px]">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-sm hover:bg-paper" aria-label={t("ui.close")}>
            <X size={22} aria-hidden />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </dialog>
  );
}
