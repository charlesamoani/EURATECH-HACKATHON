"use client";
import Link from "next/link";
import { StubView } from "@/components/StubView";
import { Logo } from "@/components/Logo";
import { Disclaimer } from "@/components/Disclaimer";

export default function NotCovered() {
  return (
    <div className="min-h-dvh bg-papier">
      <header className="mx-auto max-w-5xl px-5 py-5">
        <Link href="/">
          <Logo />
        </Link>
      </header>
      <main className="px-5 pb-16">
        <StubView />
      </main>
      <Disclaimer />
    </div>
  );
}
