/**
 * Server-only Gemini wrapper. callStructured<T>(schema, parts):
 * asks for JSON with a schema derived from Zod, validates with safeParse,
 * retries once, checks the finish reason. Anything else becomes an AiError
 * that the UI shows as GREY. Logs token counts only, never content.
 */
import "server-only";
import { GoogleGenAI, FinishReason, type Part } from "@google/genai";
import { z } from "zod";

export class AiError extends Error {
  constructor(
    public code: "NOT_CONFIGURED" | "BLOCKED" | "EMPTY" | "PARSE" | "UPSTREAM",
    message: string,
  ) {
    super(message);
  }
}

let client: GoogleGenAI | null = null;
function getClient(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY;
  if (!key || !process.env.AI_MODEL) throw new AiError("NOT_CONFIGURED", "The AI service is not configured on this server.");
  client ??= new GoogleGenAI({ apiKey: key });
  return client;
}

function jsonSchemaFor(schema: z.ZodType): unknown {
  const js = z.toJSONSchema(schema, { target: "draft-2020-12" }) as Record<string, unknown>;
  delete js.$schema;
  return js;
}

export async function callStructured<T>(schema: z.ZodType<T>, parts: Part[], systemInstruction: string): Promise<T> {
  const ai = getClient();
  const model = process.env.AI_MODEL as string;
  let lastError: AiError = new AiError("EMPTY", "No answer.");
  for (let attempt = 0; attempt < 2; attempt++) {
    let res;
    try {
      res = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseJsonSchema: jsonSchemaFor(schema),
        },
      });
    } catch {
      lastError = new AiError("UPSTREAM", "The AI service did not answer.");
      continue;
    }
    const u = res.usageMetadata;
    if (u) console.info(`[ai] tokens in=${u.promptTokenCount ?? 0} out=${u.candidatesTokenCount ?? 0}`);
    if (res.promptFeedback?.blockReason) throw new AiError("BLOCKED", "The AI service declined to read this file.");
    const finish = res.candidates?.[0]?.finishReason;
    if (finish && finish !== FinishReason.STOP) {
      if (finish === FinishReason.MAX_TOKENS) {
        lastError = new AiError("EMPTY", "The answer was cut off.");
        continue;
      }
      throw new AiError("BLOCKED", "The AI service stopped before finishing.");
    }
    const text = res.text;
    if (!text) {
      lastError = new AiError("EMPTY", "The AI service returned nothing.");
      continue;
    }
    try {
      const parsed = schema.safeParse(JSON.parse(text));
      if (parsed.success) return parsed.data;
    } catch {
      /* fall through */
    }
    lastError = new AiError("PARSE", "We could not understand the AI answer.");
  }
  throw lastError;
}
