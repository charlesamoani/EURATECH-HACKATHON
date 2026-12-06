import "server-only";
import { randomUUID } from "node:crypto";
import { db } from "./db";
import type { Sealed } from "../enquiry/seal";

const YEAR = 365 * 86_400_000;

/** One more counted visit for a listing this month. */
export async function countVisit(listingId: string, month: string): Promise<void> {
  await db().referralCount.upsert({
    where: { listingId_month: { listingId, month } },
    create: { listingId, month, count: 1 },
    update: { count: { increment: 1 } },
  });
}

/** Stores a sealed enquiry for 12 months and drops expired ones. Returns its id. */
export async function storeEnquiry(sealed: Sealed, now = new Date()): Promise<string> {
  const id = randomUUID();
  await db().partnerEnquiry.create({ data: { id, payload: JSON.stringify(sealed), createdAt: now, expiresAt: new Date(now.getTime() + YEAR) } });
  void db()
    .partnerEnquiry.deleteMany({ where: { expiresAt: { lt: now } } })
    .catch(() => undefined);
  return id;
}

export async function dashboardData(sinceMonth: string) {
  const [referrals, enquiries] = await Promise.all([
    db().referralCount.findMany({ where: { month: { gte: sinceMonth } }, orderBy: [{ month: "desc" }, { listingId: "asc" }] }),
    db().partnerEnquiry.findMany({ where: { expiresAt: { gte: new Date() } }, orderBy: { createdAt: "desc" }, take: 200 }),
  ]);
  return {
    referrals: referrals.map((r) => ({ listingId: r.listingId, month: r.month, count: r.count })),
    enquiries: enquiries.map((e) => ({ id: e.id, createdAt: e.createdAt.toISOString(), expiresAt: e.expiresAt.toISOString(), payload: e.payload })),
  };
}

export async function deleteEnquiry(id: string): Promise<boolean> {
  const r = await db().partnerEnquiry.deleteMany({ where: { id } });
  return r.count > 0;
}
