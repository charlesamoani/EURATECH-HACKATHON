/**
 * Services and partners. A listing says plainly how Cachet is linked to the
 * organisation and what, if anything, Cachet receives. The rules here decide
 * what is shown: a prospect or a partner in discussion is never shown, and a
 * paying organisation is never placed above a public service.
 */
import { z } from "zod";
import { UserCategory } from "../contracts";

/** "none": listed as a public or non-profit service, no partnership. The rest is the partnership pipeline. */
export const PARTNER_STATUSES = ["none", "prospect", "in_discussion", "pilot", "active", "inactive"] as const;
export type PartnerStatus = (typeof PARTNER_STATUSES)[number];

/** What Cachet receives from the organisation. */
export const COMMERCIAL_TYPES = ["none", "referral_fee", "paid_listing", "pilot_fee"] as const;
export type CommercialType = (typeof COMMERCIAL_TYPES)[number];

export const SERVICE_CATS = ["help_in_person", "legal_info", "admin_online", "health", "family_benefits", "jobs", "integration", "tax", "driving", "student"] as const;
export type ServiceCat = (typeof SERVICE_CATS)[number];

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const Listing = z
  .object({
    id: z.string().regex(/^[a-z0-9-]{2,40}$/),
    name: z.string().min(2).max(80),
    kind: z.enum(["public", "nonprofit", "company"]),
    category: z.enum(SERVICE_CATS),
    description: z.object({ en: z.string().min(10).max(260), fr: z.string().min(10).max(260) }),
    url: z.string().regex(/^https:\/\/[^\s"'<>]+$/),
    appliesTo: z.array(UserCategory).min(1),
    partnership: z.object({ status: z.enum(PARTNER_STATUSES), since: isoDate.optional() }),
    commercial: z.object({ type: z.enum(COMMERCIAL_TYPES), note: z.string().max(260).optional() }),
    /** Only when the organisation's own page says so. */
    costToUser: z.enum(["free", "paid", "varies"]).optional(),
    checkedOn: isoDate,
    checkedBy: z.string().min(5),
  })
  .superRefine((l, ctx) => {
    if (l.kind === "public" && l.commercial.type !== "none") ctx.addIssue({ code: "custom", message: "A public service never pays Cachet." });
    if (l.partnership.status === "none" && l.commercial.type !== "none") ctx.addIssue({ code: "custom", message: "Money without a partnership is not allowed." });
    if ((l.partnership.status === "pilot" || l.partnership.status === "active") && !l.partnership.since) ctx.addIssue({ code: "custom", message: "A pilot or partner needs a start date." });
  });
export type Listing = z.infer<typeof Listing>;

export const ServicesFile = z
  .object({ listings: z.array(Listing) })
  .superRefine((f, ctx) => {
    const ids = new Set<string>();
    for (const l of f.listings) {
      if (ids.has(l.id)) ctx.addIssue({ code: "custom", message: `Duplicate listing id ${l.id}` });
      ids.add(l.id);
    }
  });

/** Shown in the app: public and non-profit services, pilots and signed partners. Never a prospect, a discussion or a past partner. */
export function isShown(l: Listing): boolean {
  return l.partnership.status === "none" || l.partnership.status === "pilot" || l.partnership.status === "active";
}

/** The badge that says how Cachet is linked to the organisation. */
export function relationOf(l: Listing): "not_partner" | "pilot" | "partner" {
  return l.partnership.status === "active" ? "partner" : l.partnership.status === "pilot" ? "pilot" : "not_partner";
}

/** A visit can be counted (with the person's agreement) only where Cachet has a commercial link to declare. */
export function countsVisits(l: Listing): boolean {
  return isShown(l) && l.commercial.type !== "none";
}

const KIND_RANK = { public: 0, nonprofit: 1, company: 2 } as const;

export function fitsCategory(l: Listing, cat: UserCategory): boolean {
  return cat === "all" || l.appliesTo.includes("all") || l.appliesTo.includes(cat);
}

/**
 * Shown listings in display order: ones that fit the person first, then public
 * services, then associations, then companies. Payment never changes the order.
 */
export function orderListings(all: Listing[], cat: UserCategory): Listing[] {
  return all
    .filter(isShown)
    .slice()
    .sort((a, b) => Number(fitsCategory(b, cat)) - Number(fitsCategory(a, cat)) || KIND_RANK[a.kind] - KIND_RANK[b.kind] || a.name.localeCompare(b.name));
}

/** How many listings sit at each stage of the pipeline (for the organisations dashboard). */
export function pipelineCounts(all: Listing[]): Record<Exclude<PartnerStatus, "none">, number> {
  const out = { prospect: 0, in_discussion: 0, pilot: 0, active: 0, inactive: 0 };
  for (const l of all) if (l.partnership.status !== "none") out[l.partnership.status]++;
  return out;
}

/** "2026-12" for the referral counters. Months only: no day, no time. */
export function monthKey(d: Date): string {
  return d.toISOString().slice(0, 7);
}
