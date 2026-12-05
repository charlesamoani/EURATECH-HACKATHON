"use client";
import { sha256Hex } from "./hash";
import { cachedByHash } from "./engine/cache";
import type { DocType, Extraction, LetterResult } from "./contracts";
import { decideLetter } from "./letter/analyze";

export const MAX_FILE = 8 * 1024 * 1024;

function toBase64(buf: ArrayBuffer): string {
  let s = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Resize images to at most 1600 px on the long side. PDFs pass through. */
async function prepare(file: File): Promise<{ mimeType: string; dataBase64: string }> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
    return { mimeType: file.type || "application/octet-stream", dataBase64: toBase64(await file.arrayBuffer()) };
  }
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const blob: Blob = await new Promise((r) => canvas.toBlob((b) => r(b!), "image/jpeg", 0.88));
  return { mimeType: "image/jpeg", dataBase64: toBase64(await blob.arrayBuffer()) };
}

export type UploadError = { code: string; message: string };

async function post<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw (j.error ?? { code: "AI_ERROR", message: "We could not read this file." }) as UploadError;
  return j as T;
}

export async function extractSample(fileName: string, docType: DocType): Promise<Extraction> {
  const buf = await (await fetch(`/samples/${fileName}`)).arrayBuffer();
  const hash = await sha256Hex(buf);
  try {
    const { extraction } = await post<{ extraction: Extraction }>("/api/extract", { docType, hash, fileName, mimeType: "image/svg+xml" });
    return extraction;
  } catch (e) {
    // Offline demo: the cache is bundled, so fall back to it.
    const hit = cachedByHash(hash);
    if (hit?.extraction) return { ...hit.extraction, docType };
    throw e;
  }
}

export async function extractFile(file: File, docType: DocType, consented: boolean): Promise<Extraction> {
  if (file.size > MAX_FILE) throw { code: "TOO_LARGE", message: "This file is over 8 MB. Use a smaller photo or scan." } as UploadError;
  const original = await file.arrayBuffer();
  const hash = await sha256Hex(original); // ORIGINAL bytes, before any resize
  const hit = cachedByHash(hash);
  const payload = hit ? {} : await prepare(file);
  const { extraction } = await post<{ extraction: Extraction }>("/api/extract", {
    docType,
    hash,
    fileName: file.name.slice(0, 200),
    mimeType: "mimeType" in payload ? payload.mimeType : file.type,
    consented,
    ...payload,
  });
  return extraction;
}

export async function readLetterSample(fileName: string, explainLanguage: string): Promise<LetterResult> {
  const buf = await (await fetch(`/samples/${fileName}`)).arrayBuffer();
  const hash = await sha256Hex(buf);
  try {
    const { result } = await post<{ result: LetterResult }>("/api/letter", { hash, fileName, mimeType: "image/svg+xml", explainLanguage });
    return result;
  } catch (e) {
    const hit = cachedByHash(hash);
    if (hit?.letter) return decideLetter(hit.letter);
    throw e;
  }
}

export async function readLetterFile(file: File, explainLanguage: string, consented: boolean): Promise<LetterResult> {
  if (file.size > MAX_FILE) throw { code: "TOO_LARGE", message: "This file is over 8 MB." } as UploadError;
  const hash = await sha256Hex(await file.arrayBuffer());
  const payload = cachedByHash(hash) ? {} : await prepare(file);
  const { result } = await post<{ result: LetterResult }>("/api/letter", { hash, fileName: file.name.slice(0, 200), mimeType: file.type, explainLanguage, consented, ...payload });
  return result;
}

export function fetchRuntimeConfig() {
  return fetch("/api/config").then((r) => r.json() as Promise<{ tier: "free" | "paid"; demo: boolean; aiConfigured: boolean }>);
}
