/**
 * Cachet never asks for, keeps or sends a card number, an IBAN, a social security
 * number or a password. If a question contains one, it is replaced by "[removed]"
 * before the question is stored on the device or sent anywhere, and the person is told.
 * Pure and client-safe; the server runs it again.
 */
export type SensitiveKind = "number" | "iban" | "secret";

const IBAN = /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,4})?\b/gi;
/** Long runs of digits: card numbers (13-19), social security numbers (13-15), account numbers. */
const LONG_NUMBER = /\b\d(?:[ .-]?\d){11,18}\b/g;
/** "password: xyz", "my PIN is 1234", "mot de passe : abc", "code secret 1234", "CVV 123". */
const SECRET = /\b(password|passcode|pin(?: code)?|cvv|cvc|security code|mot de passe|code secret|code confidentiel|code pin|cryptogramme)\b(\s*(?:is|est|:|=|was)?\s*)(\S{3,})/gi;

export function redactSensitive(text: string): { text: string; found: SensitiveKind[] } {
  const found = new Set<SensitiveKind>();
  let out = text.replace(IBAN, (m) => {
    // An IBAN has at least some digits after the country code and checksum.
    if ((m.match(/\d/g) ?? []).length < 8) return m;
    found.add("iban");
    return "[removed]";
  });
  out = out.replace(LONG_NUMBER, () => {
    found.add("number");
    return "[removed]";
  });
  out = out.replace(SECRET, (_m, word: string, sep: string) => {
    found.add("secret");
    return `${word}${sep}[removed]`;
  });
  return { text: out, found: [...found] };
}
