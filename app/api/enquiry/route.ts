import { z } from "zod";
import { errorJson, guard } from "@/lib/guard";
import { dbConfigured } from "@/lib/server/db";
import { storeEnquiry } from "@/lib/server/partners";
import { parsePublicKey, Sealed } from "@/lib/enquiry/seal";

/** Whether enquiries can be received, and the key the browser seals them with. */
function config(): { enabled: true; publicKey: JsonWebKey } | { enabled: false; missing: string[] } {
  const publicKey = parsePublicKey(process.env.ENQUIRY_PUBLIC_KEY);
  const missing = [...(dbConfigured() ? [] : ["DATABASE_URL"]), ...(publicKey ? [] : ["ENQUIRY_PUBLIC_KEY"])];
  return publicKey && !missing.length ? { enabled: true, publicKey } : { enabled: false, missing };
}

export async function GET(req: Request) {
  const g = await guard(req, undefined, 1024);
  if (g) return errorJson(g);
  return Response.json(config(), { headers: { "cache-control": "no-store" } });
}

const Body = z.object({ sealed: Sealed, consent: z.literal(true) });

/**
 * Stores an enquiry that the browser sealed with the operator's public key.
 * The server cannot read it and never logs the body. Kept 12 months.
 */
export async function POST(req: Request) {
  const g = await guard(req, undefined, 24 * 1024);
  if (g) return errorJson(g);
  const c = config();
  if (!c.enabled) return errorJson({ status: 503, code: "ENQUIRY_OFF", message: "Enquiries are not switched on for this site yet." });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return errorJson({ status: 400, code: "BAD_REQUEST", message: "The enquiry could not be read. Try again." });
  try {
    const id = await storeEnquiry(b.data.sealed);
    return Response.json({ ok: true, ref: id.slice(0, 8) });
  } catch {
    return errorJson({ status: 503, code: "ENQUIRY_FAILED", message: "The enquiry could not be saved." });
  }
}
