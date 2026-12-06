import { z } from "zod";
import { ExplainLanguage } from "@/lib/contracts";
import { cachedByHash, cachedByName } from "@/lib/engine/cache";
import { checkTier, errorJson, guard, MAX_BYTES } from "@/lib/guard";
import { readLetter } from "@/lib/ai/extract";
import { AiError } from "@/lib/ai/client";
import { decideLetter } from "@/lib/letter/analyze";

const Body = z.object({
  hash: z.string().regex(/^[a-f0-9]{64}$/),
  fileName: z.string().max(200),
  mimeType: z.string(),
  dataBase64: z.string().optional(),
  explainLanguage: ExplainLanguage.default("en"),
  consented: z.boolean().default(false),
});

export async function POST(req: Request) {
  const g = await guard(req);
  if (g) return errorJson(g);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errorJson({ status: 400, code: "BAD_REQUEST", message: "The request was not understood." });
  const body = parsed.data;

  const hit = cachedByHash(body.hash) ?? (process.env.DEMO_MODE === "true" ? cachedByName(body.fileName) : undefined);
  if (hit?.letter) return Response.json({ result: decideLetter(hit.letter), cached: true });

  const tier = checkTier(body.hash, process.env, body.consented);
  if (tier) return errorJson(tier);
  if (!body.dataBase64) return errorJson({ status: 400, code: "BAD_REQUEST", message: "No file was sent." });
  if ((body.dataBase64.length * 3) / 4 > MAX_BYTES) return errorJson({ status: 413, code: "TOO_LARGE", message: "This file is over 8 MB." });
  try {
    const analysis = await readLetter(body.mimeType, body.dataBase64, body.explainLanguage);
    // The model reads; the code decides whether to stop.
    return Response.json({ result: decideLetter(analysis), cached: false });
  } catch (e) {
    const code = e instanceof AiError && e.code === "NOT_CONFIGURED" ? "NOT_CONFIGURED" : "AI_ERROR";
    return errorJson({ status: 502, code, message: e instanceof Error ? e.message : "We could not read this letter." });
  }
}
