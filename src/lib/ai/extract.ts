import "server-only";
import { z } from "zod";
import { DocType, Extraction, LetterAnalysis } from "../contracts";
import { callStructured } from "./client";
import { DOC_FIELDS, EXTRACTION_SYSTEM, extractionPrompt, LETTER_SYSTEM } from "./prompts";

/** Flat shape the model returns (no records, which JSON-schema subsets handle poorly). */
const AiExtraction = z.object({
  fields: z.array(z.object({ name: z.string(), value: z.string().nullable(), confidence: z.number().min(0).max(1) })),
  unreadableFields: z.array(z.string()),
});

export async function extractDocument(docType: DocType, mimeType: string, dataBase64: string): Promise<Extraction> {
  const out = await callStructured(
    AiExtraction,
    [{ inlineData: { mimeType, data: dataBase64 } }, { text: extractionPrompt(docType) }],
    EXTRACTION_SYSTEM,
  );
  const allowed = new Set(DOC_FIELDS[docType]);
  return Extraction.parse({
    docType,
    // The code keeps only the fields it asked for.
    fields: Object.fromEntries(out.fields.filter((f) => allowed.has(f.name)).map((f) => [f.name, { value: f.value, confidence: f.confidence }])),
    unreadableFields: out.unreadableFields.filter((f) => allowed.has(f)),
    corrected: [],
  });
}

export async function readLetter(mimeType: string, dataBase64: string, explainLanguage: string): Promise<LetterAnalysis> {
  return callStructured(
    LetterAnalysis,
    [{ inlineData: { mimeType, data: dataBase64 } }, { text: `Write the summary and actions in language code: ${explainLanguage}.` }],
    LETTER_SYSTEM,
  );
}

export const _docTypes = DocType.options;
