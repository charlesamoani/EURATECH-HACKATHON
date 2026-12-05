"use client";
import { useEffect } from "react";
import { useAppStore } from "@/store/useAppStore";
import { setTodayOverride } from "@/store/hooks";

/** Applies language, direction and large text to <html> from the profile. */
export function HtmlSettings() {
  const lang = useAppStore((s) => s.profile?.language ?? "en");
  const large = useAppStore((s) => s.profile?.largeText ?? false);
  useEffect(() => {
    const el = document.documentElement;
    el.lang = lang;
    el.dir = "ltr";
    el.classList.toggle("large-text", large);
  }, [lang, large]);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("today");
    if (p && /^\d{4}-\d{2}-\d{2}$/.test(p)) setTodayOverride(p);
  }, []);
  return null;
}
