/**
 * Shared by browser and server. A backup is the exported JSON, encrypted in
 * the browser with AES-GCM under a key derived from the person's passphrase.
 * Layout: "CCH1" (4) | salt (16) | iv (12) | ciphertext.
 */
export const BACKUP_MAGIC = "CCH1";
export const BACKUP_MAX_BYTES = 1024 * 1024;
export const BACKUP_DAYS = 30;
const ALPHABET = "ABCDEFGHJKMNPQRSTVWXYZ23456789"; // no 0/O, 1/I/L, U

export function hasMagic(bytes: Uint8Array): boolean {
  return bytes.length > 32 && String.fromCharCode(...bytes.slice(0, 4)) === BACKUP_MAGIC;
}

/** 12 random characters, shown as XXXX-XXXX-XXXX. */
export function newCode(random: (n: number) => Uint8Array): string {
  const bytes = random(12);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export function normaliseCode(input: string): string | null {
  const c = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return c.length === 12 && [...c].every((ch) => ALPHABET.includes(ch)) ? c : null;
}

export function formatCode(code: string): string {
  return code.match(/.{1,4}/g)?.join("-") ?? code;
}
