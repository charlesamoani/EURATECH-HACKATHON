import { describe, expect, it } from "vitest";
import servicesJson from "@content/services.json";
import { Listing, ServicesFile, countsVisits, isShown, monthKey, orderListings, pipelineCounts, relationOf, type Listing as L } from "@/lib/services/listings";

const base: L = {
  id: "xx",
  name: "Xx office",
  kind: "public",
  category: "help_in_person",
  description: { en: "Something useful here.", fr: "Quelque chose d'utile." },
  url: "https://example.org/",
  appliesTo: ["all"],
  partnership: { status: "none" },
  commercial: { type: "none" },
  checkedOn: "2026-12-06",
  checkedBy: "a person, by hand",
};
const mk = (o: Partial<L>): L => ({ ...base, ...o });

describe("services content", () => {
  it("parses, and every listing is a public service or association with no money involved", () => {
    const f = ServicesFile.parse(servicesJson);
    expect(f.listings.length).toBeGreaterThan(5);
    for (const l of f.listings) {
      expect(l.partnership.status).toBe("none");
      expect(l.commercial.type).toBe("none");
      expect(l.kind).not.toBe("company");
    }
  });
});

describe("listing rules", () => {
  it("refuses money from a public service or without a partnership", () => {
    expect(Listing.safeParse(mk({ commercial: { type: "referral_fee" } })).success).toBe(false);
    expect(Listing.safeParse(mk({ kind: "company", commercial: { type: "paid_listing" } })).success).toBe(false);
    expect(Listing.safeParse(mk({ kind: "company", partnership: { status: "active" }, commercial: { type: "paid_listing" } })).success).toBe(false); // no start date
    expect(Listing.safeParse(mk({ kind: "company", partnership: { status: "active", since: "2026-11-01" }, commercial: { type: "paid_listing" } })).success).toBe(true);
  });

  it("never shows a prospect, a discussion or a past partner", () => {
    for (const status of ["prospect", "in_discussion", "inactive"] as const) expect(isShown(mk({ kind: "company", partnership: { status } }))).toBe(false);
    expect(isShown(mk({ kind: "company", partnership: { status: "pilot", since: "2026-11-01" } }))).toBe(true);
    expect(relationOf(mk({ partnership: { status: "pilot", since: "2026-11-01" } }))).toBe("pilot");
    expect(relationOf(mk({ partnership: { status: "active", since: "2026-11-01" } }))).toBe("partner");
    expect(relationOf(base)).toBe("not_partner");
  });

  it("puts public services above paying companies, whatever they pay", () => {
    const paid = mk({ id: "a-paid", name: "Aaa Bank", kind: "company", partnership: { status: "active", since: "2026-01-01" }, commercial: { type: "paid_listing" } });
    const pub = mk({ id: "z-pub", name: "Zzz Office" });
    const ngo = mk({ id: "m-ngo", name: "Mmm", kind: "nonprofit" });
    expect(orderListings([paid, ngo, pub], "student").map((l) => l.id)).toEqual(["z-pub", "m-ngo", "a-paid"]);
  });

  it("puts listings for the person's category first", () => {
    const fam = mk({ id: "fam", name: "Bb", appliesTo: ["family"] });
    const stu = mk({ id: "stu", name: "Cc", appliesTo: ["student"] });
    expect(orderListings([fam, stu], "student")[0].id).toBe("stu");
  });

  it("counts visits only where there is a commercial link to declare", () => {
    expect(countsVisits(base)).toBe(false);
    expect(countsVisits(mk({ kind: "company", partnership: { status: "active", since: "2026-01-01" }, commercial: { type: "referral_fee" } }))).toBe(true);
    expect(countsVisits(mk({ kind: "company", partnership: { status: "prospect" }, commercial: { type: "referral_fee" } }))).toBe(false);
  });

  it("counts the pipeline and keys months without days", () => {
    const c = pipelineCounts([base, mk({ partnership: { status: "prospect" } }), mk({ partnership: { status: "pilot", since: "2026-01-01" } })]);
    expect(c).toEqual({ prospect: 1, in_discussion: 0, pilot: 1, active: 0, inactive: 0 });
    expect(monthKey(new Date("2026-12-06T10:00:00Z"))).toBe("2026-12");
  });
});
