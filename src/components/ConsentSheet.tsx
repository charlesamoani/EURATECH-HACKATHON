"use client";
import { useEffect, useRef } from "react";
import { useT } from "@/store/hooks";
import { buttonVariants } from "./ui/button";
import { Pictogram } from "./Pictogram";

/** Shown before the first real upload. Stores consentedToUploadsOn locally. */
export function ConsentSheet({ onAccept, onSamples, onClose }: { onAccept: () => void; onSamples: () => void; onClose: () => void }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="consent-title"
      className="m-0 mt-auto w-full max-w-none rounded-t-2xl bg-white p-0 backdrop:bg-nuit/60 sm:m-auto sm:max-w-lg sm:rounded-2xl"
    >
      <div className="p-6 sm:p-8">
        <Pictogram name="shield" size={56} />
        <h2 id="consent-title" className="mt-3 font-display text-2xl font-extrabold">
          {t("consent.title")}
        </h2>
        <ul className="mt-4 space-y-3 text-[16px] text-graphite">
          {(["consent.what", "consent.who", "consent.keep", "consent.wrong"] as const).map((k) => (
            <li key={k} className="flex gap-3">
              <span className="mt-2 size-2 shrink-0 rounded-full bg-encre" aria-hidden />
              {t(k)}
            </li>
          ))}
        </ul>
        <div className="mt-6 grid gap-2">
          <button type="button" onClick={onAccept} className={buttonVariants({ size: "lg" })}>
            {t("consent.yes")}
          </button>
          <button type="button" onClick={onSamples} className={buttonVariants({ variant: "secondary", size: "lg" })}>
            {t("consent.no")}
          </button>
        </div>
      </div>
    </dialog>
  );
}
