import en from "./en.json";
import fr from "./fr.json";
import type { Language } from "@/lib/contracts";

export type I18nKey = keyof typeof en;
const dicts: Record<Language, Record<string, string>> = { en, fr };

export function translate(lang: Language, key: I18nKey, vars?: Record<string, string | number>): string {
  let s = dicts[lang]?.[key] ?? en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
