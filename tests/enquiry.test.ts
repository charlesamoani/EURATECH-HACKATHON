import { describe, expect, it } from "vitest";
import { EnquiryFields, Sealed, enquiryText, newKeyPair, parsePublicKey, seal, unseal } from "@/lib/enquiry/seal";
import { tokenOk } from "@/lib/server/token";

const fields: EnquiryFields = {
  orgName: "Example Training Institute",
  orgType: "university",
  contactName: "Sam Example",
  email: "sam@example.org",
  interest: "pilot",
  message: "A fictional enquiry about a pilot, with accents: é à ç.",
  sentAt: "2026-12-06T09:00:00.000Z",
};

describe("sealed enquiries", () => {
  it("only the private key opens what the public key sealed, and the sealed form hides the text", async () => {
    const { publicJwk, privateJwk } = await newKeyPair();
    const pub = parsePublicKey(JSON.stringify({ kty: publicJwk.kty, n: publicJwk.n, e: publicJwk.e }))!;
    const s = await seal(pub, enquiryText(fields));
    expect(Sealed.safeParse(s).success).toBe(true);
    const raw = JSON.stringify(s);
    for (const bit of ["Example Training", "sam@example.org", "Sam Example", "fictional"]) expect(raw).not.toContain(bit);
    expect(EnquiryFields.parse(JSON.parse(await unseal(privateJwk, s)))).toEqual(fields);

    const other = await newKeyPair();
    await expect(unseal(other.privateJwk, s)).rejects.toThrow();
  }, 30_000);

  it("refuses a private key, or anything that is not an RSA public key, as ENQUIRY_PUBLIC_KEY", async () => {
    const { privateJwk } = await newKeyPair();
    expect(parsePublicKey(JSON.stringify(privateJwk))).toBeNull();
    expect(parsePublicKey("not json")).toBeNull();
    expect(parsePublicKey(JSON.stringify({ kty: "EC", x: "a", y: "b" }))).toBeNull();
    expect(parsePublicKey(undefined)).toBeNull();
  }, 30_000);

  it("checks the fields before sealing", () => {
    expect(EnquiryFields.safeParse({ ...fields, email: "nope" }).success).toBe(false);
    expect(EnquiryFields.safeParse({ ...fields, message: "short" }).success).toBe(false);
    expect(EnquiryFields.safeParse({ ...fields, orgType: "bank" }).success).toBe(false);
  });
});

describe("dashboard code", () => {
  it("opens only with the configured code, and never when none or a short one is configured", () => {
    const code = "a-long-enough-dashboard-code-123";
    expect(tokenOk(code, code)).toBe(true);
    expect(tokenOk(code + "x", code)).toBe(false);
    expect(tokenOk("", code)).toBe(false);
    expect(tokenOk(null, code)).toBe(false);
    expect(tokenOk("anything", undefined)).toBe(false);
    expect(tokenOk("short", "short")).toBe(false);
  });
});
