import Link from "next/link";
import { Logo } from "./Logo";

const DEFAULT_NOTE = "Not legal advice. We cannot promise any office will accept your documents. Documents you upload are sent to an AI service to be read.";

export function LegalLayout({ title, children, note = DEFAULT_NOTE }: { title: string; children: React.ReactNode; note?: string }) {
  return (
    <div className="min-h-dvh bg-papier">
      <header className="mx-auto max-w-3xl px-5 py-5">
        <Link href="/">
          <Logo />
        </Link>
      </header>
      <main id="main" className="mx-auto max-w-3xl px-5 pb-20 pt-4">
        <h1 className="font-display text-4xl font-extrabold">{title}</h1>
        <div className="mt-8 space-y-6 text-[17px] leading-relaxed text-graphite [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_code]:rounded [&_code]:bg-brume [&_code]:px-1.5">
          {children}
        </div>
        <p className="mt-12 rounded-[var(--radius-card)] border border-brume bg-white p-4 text-sm">{note}</p>
      </main>
    </div>
  );
}
