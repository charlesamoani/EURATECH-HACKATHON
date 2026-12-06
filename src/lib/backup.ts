"use client";
/**
 * Encrypted move to another device. The exported JSON is encrypted here, in
 * the browser, before upload. The passphrase never leaves the device.
 */
import { BACKUP_MAGIC, formatCode, normaliseCode } from "./backupFormat";

const ITERATIONS = 250_000;
const enc = new TextEncoder();

async function keyFrom(passphrase: string, salt: Uint8Array<ArrayBuffer>) {
  const base = await crypto.subtle.importKey("raw", enc.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function encryptBackup(json: string, passphrase: string): Promise<Uint8Array<ArrayBuffer>> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFrom(passphrase, salt);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(json)));
  const out = new Uint8Array(4 + 16 + 12 + ct.length);
  out.set(enc.encode(BACKUP_MAGIC), 0);
  out.set(salt, 4);
  out.set(iv, 20);
  out.set(ct, 32);
  return out;
}

export async function decryptBackup(bytes: Uint8Array<ArrayBuffer>, passphrase: string): Promise<string> {
  const salt = bytes.slice(4, 20);
  const iv = bytes.slice(20, 32);
  const key = await keyFrom(passphrase, salt);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, bytes.slice(32));
  return new TextDecoder().decode(pt);
}

export type BackupError = "bad_code" | "not_found" | "wrong_passphrase" | "unavailable" | "failed";

export async function uploadBackup(json: string, passphrase: string): Promise<{ code: string; expiresAt: string }> {
  const body = await encryptBackup(json, passphrase);
  const res = await fetch("/api/backup", { method: "POST", headers: { "content-type": "application/octet-stream" }, body });
  if (!res.ok) throw new Error(res.status === 503 ? "unavailable" : "failed");
  const data = (await res.json()) as { code: string; expiresAt: string };
  return { code: formatCode(data.code), expiresAt: data.expiresAt };
}

export async function downloadBackup(codeInput: string, passphrase: string): Promise<string> {
  const code = normaliseCode(codeInput);
  if (!code) throw new Error("bad_code");
  const res = await fetch(`/api/backup/${code}`, { cache: "no-store" });
  if (res.status === 404) throw new Error("not_found");
  if (!res.ok) throw new Error(res.status === 503 ? "unavailable" : "failed");
  const bytes = new Uint8Array(await res.arrayBuffer());
  try {
    return await decryptBackup(bytes, passphrase);
  } catch {
    throw new Error("wrong_passphrase");
  }
}

export async function deleteBackup(codeInput: string): Promise<boolean> {
  const code = normaliseCode(codeInput);
  if (!code) return false;
  const res = await fetch(`/api/backup/${code}`, { method: "DELETE" });
  return res.ok;
}
