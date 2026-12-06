import { randomUUID } from "node:crypto";
import { db, dbConfigured } from "@/lib/server/db";
import { storage, storageConfigured } from "@/lib/server/storage";

/**
 * Round-trip check of each wired service: a query on Postgres and a
 * write/read/delete of a throwaway object in the bucket. No user data.
 */
export async function GET(req: Request) {
  // In production, only callers holding HEALTH_TOKEN may run the round trip.
  if (process.env.NODE_ENV === "production" && (!process.env.HEALTH_TOKEN || req.headers.get("x-health-token") !== process.env.HEALTH_TOKEN)) {
    return new Response("Not found", { status: 404 });
  }
  const out: Record<string, { ok: boolean; detail: string }> = {};

  if (!dbConfigured()) out.postgres = { ok: false, detail: "DATABASE_URL not set" };
  else {
    try {
      const counters = await db().rateCounter.count();
      const backups = await db().backup.count();
      out.postgres = { ok: true, detail: `rate_counters=${counters} backups=${backups}` };
    } catch (e) {
      out.postgres = { ok: false, detail: (e as Error).name };
    }
  }

  if (!storageConfigured()) out.objectStorage = { ok: false, detail: "AWS_* storage env vars not set" };
  else {
    const key = `health/${randomUUID()}.txt`;
    try {
      await storage().upload(key, "ok", { contentType: "text/plain" });
      const text = await (await storage().download(key)).text();
      await storage().delete(key);
      out.objectStorage = { ok: text === "ok", detail: text === "ok" ? "write, read, delete" : "read mismatch" };
    } catch (e) {
      out.objectStorage = { ok: false, detail: (e as Error).name };
    }
  }

  const ok = Object.values(out).every((s) => s.ok);
  return Response.json({ ok, services: out }, { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } });
}
