import { z } from "zod";
import { Extraction, Profile } from "@/lib/contracts";
import { packs, ruleMessages } from "@/lib/content";
import { evaluate } from "@/lib/engine/evaluate";
import { errorJson, guard } from "@/lib/guard";

const Body = z.object({
  packId: z.string(),
  profile: Profile.partial(),
  extractions: z.record(z.string(), Extraction),
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slotFilter: z.array(z.string()).optional(),
});

/** The code decides: the same pure evaluate() the browser uses. */
export async function POST(req: Request) {
  const g = await guard(req);
  if (g) return errorJson(g);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errorJson({ status: 400, code: "BAD_REQUEST", message: "The request was not understood." });
  const { packId, profile, extractions, today, slotFilter } = parsed.data;
  const pack = packs[packId];
  if (!pack) return errorJson({ status: 400, code: "BAD_REQUEST", message: "Unknown pack." });
  return Response.json({ report: evaluate(pack, profile, extractions, today, ruleMessages, slotFilter) });
}
