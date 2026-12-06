"use client";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { HandOffBlock } from "@/components/HandOffBlock";
import { Disclaimer } from "@/components/Disclaimer";
import { useT } from "@/store/hooks";
import { buttonVariants } from "@/components/ui/button";

/** Safe exit when the user has no valid permit. Stores nothing. */
export default function HelpPage() {
  const t = useT();
  return (
    <div className="min-h-dvh bg-papier">
      <header className="mx-auto max-w-3xl px-5 py-5">
        <Link href="/">
          <Logo />
        </Link>
      </header>
      <main id="main" className="mx-auto max-w-3xl px-5 pb-16 pt-6">
        <h1 className="font-display text-4xl font-extrabold">{t("help.title")}</h1>
        <p className="mt-3 text-xl text-graphite">{t("help.sub")}</p>
        <div className="mt-8">
          <HandOffBlock />
        </div>
        <Link href="/" className={buttonVariants({ variant: "secondary", size: "lg" }) + " mt-8"}>
          ← Home
        </Link>
      </main>
      <Disclaimer />
    </div>
  );
}
