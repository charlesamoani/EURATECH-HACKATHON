"use client";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { useT } from "@/store/hooks";
import { buttonVariants } from "./ui/button";
import { LogoMark } from "@/components/Logo";

/** Shown by error boundaries. Never shows the error text: it may hold personal data. */
export function ErrorView({ retry }: { retry?: () => void }) {
  const t = useT();
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <LogoMark size={72} />
      <h1 className="mt-5 font-display text-3xl font-extrabold">{t("err.title")}</h1>
      <p className="mt-3 text-lg text-ink-soft">{t("err.body")}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {retry && (
          <button type="button" onClick={retry} className={buttonVariants({ size: "lg" })}>
            <RotateCcw size={18} aria-hidden /> {t("err.retry")}
          </button>
        )}
        <Link href="/app" className={buttonVariants({ variant: "secondary", size: "lg" })}>
          {t("err.home")}
        </Link>
      </div>
    </div>
  );
}
