"use client";
import Link from "next/link";
import { useT } from "@/store/hooks";
import { buttonVariants } from "@/components/ui/button";
import { Mascot } from "@/components/game/Mascot";

export default function NotFound() {
  const t = useT();
  return (
    <main className="grid min-h-dvh place-items-center bg-papier px-5">
      <div className="max-w-md text-center">
        <Mascot size={72} className="mx-auto" />
        <p className="mt-5 font-display text-6xl font-extrabold text-encre">404</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold">{t("nf.title")}</h1>
        <p className="mt-3 text-lg text-graphite">{t("nf.body")}</p>
        <Link href="/" className={`${buttonVariants({ size: "lg" })} mt-6`}>
          {t("nf.home")}
        </Link>
      </div>
    </main>
  );
}
