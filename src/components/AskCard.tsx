"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import { useT } from "@/store/hooks";
import { buttonVariants } from "./ui/button";
import { cn } from "@/lib/cn";

/** Ask Cachet AI from the Today page: the question opens the assistant and is asked there. */
export function AskCard() {
  const t = useT();
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const v = q.trim();
        router.push(v.length >= 2 ? `/app/ask?${new URLSearchParams({ q: v.slice(0, 600) })}` : "/app/ask");
      }}
      className="rounded-[var(--radius-card)] bg-nuit p-5 text-white"
    >
      <p className="flex items-center gap-2 font-display text-lg font-bold">
        <Sparkles size={18} aria-hidden /> {t("today.ask.title")}
      </p>
      <p className="mt-0.5 text-sm text-white/80">{t("today.ask.sub")}</p>
      <div className="mt-3 flex gap-2">
        <label htmlFor="today-ask" className="sr-only">
          {t("today.ask.label")}
        </label>
        <input
          id="today-ask"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          maxLength={600}
          placeholder={t("ask.cat.health.q")}
          className="h-12 min-w-0 flex-1 rounded-xl border-2 border-white/20 bg-white px-3 text-nuit outline-none placeholder:text-none focus:border-encre-clair"
        />
        <button type="submit" className={cn(buttonVariants({ size: "lg" }), "shrink-0")}>
          {t("today.ask.go")} <ArrowRight size={16} aria-hidden />
        </button>
      </div>
    </form>
  );
}
