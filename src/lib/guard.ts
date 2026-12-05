/**
 * Guard for every API route: origin check, per-IP rate limit, size limit,
 * daily cap and the free-tier gate (samples only when AI_TIER=free).
 * In-memory counters: fine for a demo, reset on each server start.
 */
import { isSampleHash } from "./engine/cache";

export const MAX_BYTES = 8 * 1024 * 1024;
export const PER_MINUTE = 20;

export type GuardError = { status: number; code: "FORBIDDEN_ORIGIN" | "RATE_LIMITED" | "TOO_LARGE" | "SAMPLES_ONLY"; message: string };

type Env = { ALLOWED_ORIGIN?: string; NODE_ENV?: string; DAILY_REQUEST_CAP?: string; AI_TIER?: string };

const minuteHits = new Map<string, number[]>();
let daily = { day: "", count: 0 };

export function _resetGuard() {
  minuteHits.clear();
  daily = { day: "", count: 0 };
}

export function checkOrigin(headers: Headers, env: Env): GuardError | null {
  const origin = headers.get("origin") ?? "";
  const referer = headers.get("referer") ?? "";
  const allowed = (env.ALLOWED_ORIGIN ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const isLocal = (u: string) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(u);
  const ok = (u: string) => !!u && (allowed.some((a) => u === a || u.startsWith(a + "/")) || (env.NODE_ENV !== "production" && isLocal(u)));
  if (ok(origin) && (!referer || ok(referer))) return null;
  if (!origin && ok(referer)) return null;
  return { status: 403, code: "FORBIDDEN_ORIGIN", message: "This request did not come from this site." };
}

export function checkRate(ip: string, now = Date.now()): GuardError | null {
  const hits = (minuteHits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (hits.length >= PER_MINUTE) return { status: 429, code: "RATE_LIMITED", message: "Too many requests. Wait a minute and try again." };
  hits.push(now);
  minuteHits.set(ip, hits);
  return null;
}

export function checkDaily(env: Env, now = new Date()): GuardError | null {
  const day = now.toISOString().slice(0, 10);
  if (daily.day !== day) daily = { day, count: 0 };
  const cap = Number(env.DAILY_REQUEST_CAP ?? 300);
  if (daily.count >= cap) return { status: 429, code: "RATE_LIMITED", message: "The daily limit for this demo was reached. Try sample files or come back tomorrow." };
  daily.count++;
  return null;
}

export function checkSize(contentLength: number | null): GuardError | null {
  if (contentLength !== null && contentLength > MAX_BYTES) return { status: 413, code: "TOO_LARGE", message: "This file is over 8 MB. Use a smaller photo or scan." };
  return null;
}

/** Free tier: only files whose hash is in the samples manifest. */
export function checkTier(hash: string, env: Env, consented: boolean): GuardError | null {
  if (isSampleHash(hash)) return null;
  if (env.AI_TIER !== "paid") return { status: 403, code: "SAMPLES_ONLY", message: "Test mode: use sample documents only." };
  if (!consented) return { status: 403, code: "SAMPLES_ONLY", message: "Accept the consent screen before a real upload." };
  return null;
}

export function guard(req: Request, env: Env = process.env as Env): GuardError | null {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  return (
    checkOrigin(req.headers, env) ??
    checkSize(Number(req.headers.get("content-length") ?? "0") || null) ??
    checkRate(ip) ??
    checkDaily(env)
  );
}

export function errorJson(e: GuardError | { status: number; code: string; message: string }) {
  return Response.json({ error: { code: e.code, message: e.message } }, { status: e.status });
}
