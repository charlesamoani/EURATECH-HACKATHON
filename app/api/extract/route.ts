import { z } from "zod";
import { ExtractRequest } from "@/lib/contracts";
import { cachedByHash, cachedByName } from "@/lib/engine/cache";
import { checkTier, errorJson, guard, MAX_BYTES } from "@/lib/guard";
import { AiError } from "@/lib/ai/client";
import { extractDocument } from "@/lib/ai/extract";

const Body = ExtractRequest.extend({ consented: z.boolean().default(false) });

export async function POST(req: Request) {
  const g = await guard(req);
  if (g) return errorJson(g);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errorJson({ status: 400, code: "BAD_REQUEST", message: "The request was not understood." });
  const body = parsed.data;

  // Cache first: a known sample never reaches the AI service.
  const hit = cachedByHash(body.hash) ?? (process.env.DEMO_MODE === "true" ? cachedByName(body.fileName) : undefined);
  if (hit?.extraction) return Response.json({ extraction: { ...hit.extraction, docType: body.docType }, cached: true });

  const tier = checkTier(body.hash, process.env, body.consented);
  if (tier) return errorJson(tier);
  if (!body.dataBase64) return errorJson({ status: 400, code: "BAD_REQUEST", message: "No file was sent." });
  if ((body.dataBase64.length * 3) / 4 > MAX_BYTES) return errorJson({ status: 413, code: "TOO_LARGE", message: "This file is over 8 MB." });

  try {
    const extraction = await extractDocument(body.docType, body.mimeType, body.dataBase64);
    return Response.json({ extraction: { ...extraction, fileName: body.fileName, hash: body.hash }, cached: false });
  } catch (e) {
    const code = e instanceof AiError && e.code === "NOT_CONFIGURED" ? "NOT_CONFIGURED" : "AI_ERROR";
    return errorJson({ status: 502, code, message: e instanceof Error ? e.message : "We could not read this file." });
  }
}
