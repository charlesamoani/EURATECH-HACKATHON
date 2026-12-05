"use client";
import { useEffect, useState } from "react";
import { Volume2, Square } from "lucide-react";
import { buttonVariants } from "./ui/button";
import { cn } from "@/lib/cn";
import { useLang, useT } from "@/store/hooks";

/** Uses the browser speech API. Hidden when no voice exists for the language. */
export function ReadAloudButton({ text, className }: { text: string; className?: string }) {
  const lang = useLang();
  const t = useT();
  const [available, setAvailable] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const check = () => setAvailable(window.speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith(lang)));
    check();
    window.speechSynthesis.addEventListener("voiceschanged", check);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", check);
      window.speechSynthesis.cancel();
    };
  }, [lang]);

  if (!available) return null;
  const toggle = () => {
    const s = window.speechSynthesis;
    if (speaking) {
      s.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "fr" ? "fr-FR" : "en-GB";
    u.rate = 0.95;
    u.onend = () => setSpeaking(false);
    s.speak(u);
    setSpeaking(true);
  };
  return (
    <button type="button" onClick={toggle} className={cn(buttonVariants({ variant: "secondary" }), className)} aria-pressed={speaking}>
      {speaking ? <Square size={16} aria-hidden /> : <Volume2 size={18} aria-hidden />}
      {t("step.readit")}
    </button>
  );
}
