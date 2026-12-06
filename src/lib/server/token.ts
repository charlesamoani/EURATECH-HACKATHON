import { createHash, timingSafeEqual } from "node:crypto";

/** Compares a token sent by a caller with the configured one in constant time. No token configured means no access. */
export function tokenOk(given: string | null | undefined, expected: string | undefined): boolean {
  if (!expected || expected.length < 24 || !given) return false;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}
