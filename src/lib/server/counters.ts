import "server-only";
import { createHash } from "node:crypto";
import { db } from "./db";

/** Salted hash so the database never holds a raw IP address. */
export function ipKey(ip: string): string {
  const salt = process.env.COUNTER_SALT ?? "cachet";
  return "m:" + createHash("sha256").update(salt + ip).digest("hex").slice(0, 32);
}

/** Atomically add one hit to a fixed window and return the new count. */
export async function hit(key: string, windowStart: Date): Promise<number> {
  const row = await db().rateCounter.upsert({
    where: { key_windowStart: { key, windowStart } },
    create: { key, windowStart, count: 1 },
    update: { count: { increment: 1 } },
    select: { count: true },
  });
  // Occasional cleanup of windows older than two days.
  if (Math.random() < 0.02) {
    void db()
      .rateCounter.deleteMany({ where: { windowStart: { lt: new Date(Date.now() - 2 * 86_400_000) } } })
      .catch(() => undefined);
  }
  return row.count;
}

export function minuteStart(now: Date): Date {
  return new Date(Math.floor(now.getTime() / 60_000) * 60_000);
}

export function dayStart(now: Date): Date {
  return new Date(now.toISOString().slice(0, 10) + "T00:00:00.000Z");
}
