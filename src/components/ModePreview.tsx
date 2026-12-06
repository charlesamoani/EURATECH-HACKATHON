"use client";
import type { UiMode } from "@/lib/contracts";
import { Pictogram } from "./Pictogram";
import { StampChip } from "./Chips";

/** A live mini preview of the same step in each instruction style. */
export function ModePreview({ mode }: { mode: UiMode }) {
  if (mode === "guided")
    return (
      <div className="flex flex-col items-center gap-1.5 rounded-lg bg-papier p-3 text-center" aria-hidden>
        <Pictogram name="stamp" size={40} />
        <div className="font-display text-[15px] font-bold leading-tight text-nuit">Confirm your visa online</div>
        <div className="space-y-0.5 text-left text-[12px] text-graphite">
          <div>① Open the ANEF site</div>
          <div>② Type your visa number</div>
          <div>③ Pay the tax</div>
        </div>
        <StampChip className="text-[10px]">VLS-TS</StampChip>
      </div>
    );
  if (mode === "standard")
    return (
      <div className="rounded-lg bg-papier p-3 text-left" aria-hidden>
        <div className="flex items-center gap-2">
          <Pictogram name="stamp" size={22} />
          <div className="font-display text-[14px] font-bold text-nuit">Confirm your VLS-TS visa online</div>
        </div>
        <div className="mt-1 text-[12px] text-graphite">Your visa works as a permit once confirmed.</div>
        <div className="mt-1.5 flex flex-wrap gap-1 text-[11px]">
          <span className="rounded bg-white px-1.5 py-0.5">☐ Passport</span>
          <span className="rounded bg-white px-1.5 py-0.5">☐ Visa no.</span>
          <span className="rounded bg-white px-1.5 py-0.5">20 min</span>
        </div>
      </div>
    );
  return (
    <div className="rounded-lg bg-papier p-3 font-mono text-[11px] leading-relaxed text-graphite" aria-hidden>
      <div className="flex justify-between gap-2 border-b border-brume pb-1">
        <span className="font-bold text-nuit">s06 Validate VLS-TS</span>
        <span className="text-warn">Soon</span>
      </div>
      <div className="flex justify-between gap-2 pt-1">
        <span>ANEF · F2231</span>
        <span>[Open] [Done]</span>
      </div>
    </div>
  );
}
