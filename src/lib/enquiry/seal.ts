/**
 * Organisation enquiries are sealed in the browser before they are sent:
 * a fresh AES-GCM key encrypts the text, and the operator's RSA-OAEP public
 * key wraps that key. The server stores the sealed form and cannot open it;
 * only the holder of the private key can, on their own device.
 * Uses Web Crypto, so it runs the same in the browser, Node and the tests.
 */
import { z } from "zod";

export const Sealed = z.object({
  v: z.literal(1),
  key: z.string().regex(/^[A-Za-z0-9+/=]{300,1100}$/),
  iv: z.string().regex(/^[A-Za-z0-9+/=]{16}$/),
  data: z.string().regex(/^[A-Za-z0-9+/=]{20,16000}$/),
});
export type Sealed = z.infer<typeof Sealed>;

/** What an organisation sends. Checked in the browser before sealing; the server cannot read it. */
export const EnquiryFields = z.object({
  orgName: z.string().trim().min(2).max(120),
  orgType: z.enum(["university", "employer", "association", "public_body", "service_provider", "other"]),
  contactName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  role: z.string().trim().max(120).optional(),
  interest: z.enum(["listing", "pilot", "other"]),
  message: z.string().trim().min(10).max(2000),
  sentAt: z.string(),
});
export type EnquiryFields = z.infer<typeof EnquiryFields>;

const RSA = { name: "RSA-OAEP", hash: "SHA-256" } as const;

const b64 = (b: ArrayBuffer | Uint8Array) => {
  const u = b instanceof Uint8Array ? b : new Uint8Array(b);
  let s = "";
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s);
};
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** A public key JWK as set in ENQUIRY_PUBLIC_KEY. */
export function parsePublicKey(raw: string | undefined): JsonWebKey | null {
  if (!raw) return null;
  try {
    const k = JSON.parse(raw) as JsonWebKey;
    if (k.kty !== "RSA" || !k.n || !k.e || k.d) return null; // a private key must never be configured here
    return { kty: "RSA", n: k.n, e: k.e, alg: "RSA-OAEP-256", ext: true };
  } catch {
    return null;
  }
}

export async function seal(publicJwk: JsonWebKey, text: string): Promise<Sealed> {
  const pub = await crypto.subtle.importKey("jwk", publicJwk, RSA, false, ["encrypt"]);
  const aes = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aes, new TextEncoder().encode(text));
  const raw = await crypto.subtle.exportKey("raw", aes);
  const key = await crypto.subtle.encrypt(RSA, pub, raw);
  return { v: 1, key: b64(key), iv: b64(iv), data: b64(data) };
}

export async function unseal(privateJwk: JsonWebKey, s: Sealed): Promise<string> {
  const priv = await crypto.subtle.importKey("jwk", { ...privateJwk, alg: "RSA-OAEP-256" }, RSA, false, ["decrypt"]);
  const raw = await crypto.subtle.decrypt(RSA, priv, unb64(s.key));
  const aes = await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(s.iv) }, aes, unb64(s.data));
  return new TextDecoder().decode(pt);
}

/** A new key pair for the operator (scripts/enquiry-keys.ts). */
export async function newKeyPair(): Promise<{ publicJwk: JsonWebKey; privateJwk: JsonWebKey }> {
  const kp = await crypto.subtle.generateKey({ ...RSA, modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]) }, true, ["encrypt", "decrypt"]);
  return { publicJwk: await crypto.subtle.exportKey("jwk", kp.publicKey), privateJwk: await crypto.subtle.exportKey("jwk", kp.privateKey) };
}

/** The text the operator reads back: plain lines, nothing rendered as HTML. */
export function enquiryText(f: EnquiryFields): string {
  return JSON.stringify(f);
}
