import { z } from "zod";
import { errorJson, guard } from "@/lib/guard";
import { dbConfigured } from "@/lib/server/db";
import { countVisit } from "@/lib/server/partners";
import { listingById } from "@/lib/services/data";
import { countsVisits, monthKey } from "@/lib/services/listings";

const Body = z.object({ listingId: z.string().max(40), consent: z.literal(true) });

/**
 * Adds one to this month's count for a listing, only after the person agreed in
 * the consent sheet. Nothing else is stored: no person, no IP, no time of day.
 */
export async function POST(req: Request) {
  const g = await guard(req, undefined, 1024);
  if (g) return errorJson(g);
  const b = Body.safeParse(await req.json().catch(() => null));
  const l = b.success ? listingById(b.data.listingId) : undefined;
  if (!b.success || !l || !countsVisits(l)) return errorJson({ status: 400, code: "BAD_REQUEST", message: "This listing does not count visits." });
  if (!dbConfigured()) return errorJson({ status: 503, code: "COUNT_OFF", message: "Visit counts are not switched on for this site." });
  try {
    await countVisit(l.id, monthKey(new Date()));
    return Response.json({ ok: true });
  } catch {
    return errorJson({ status: 503, code: "COUNT_OFF", message: "The visit could not be counted." });
  }
}
