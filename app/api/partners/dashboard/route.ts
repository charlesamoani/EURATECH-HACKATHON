import { z } from "zod";
import { checkOrigin, errorJson, guard } from "@/lib/guard";
import { dbConfigured } from "@/lib/server/db";
import { dashboardData, deleteEnquiry } from "@/lib/server/partners";
import { tokenOk } from "@/lib/server/token";
import { monthKey } from "@/lib/services/listings";

const notFound = () => new Response("Not found", { status: 404 });

/** Operator view: monthly visit counts and sealed enquiries. Needs PARTNER_DASHBOARD_TOKEN; without it the route does not exist. */
export async function GET(req: Request) {
  if (!process.env.PARTNER_DASHBOARD_TOKEN) return notFound();
  const g = await guard(req, undefined, 1024);
  if (g) return errorJson(g);
  if (!tokenOk(req.headers.get("x-dashboard-token"), process.env.PARTNER_DASHBOARD_TOKEN)) return errorJson({ status: 401, code: "BAD_TOKEN", message: "That code does not open the dashboard." });
  if (!dbConfigured()) return Response.json({ referrals: [], enquiries: [], database: false }, { headers: { "cache-control": "no-store" } });
  const since = new Date();
  since.setUTCMonth(since.getUTCMonth() - 11);
  try {
    return Response.json({ ...(await dashboardData(monthKey(since))), database: true }, { headers: { "cache-control": "no-store" } });
  } catch {
    return errorJson({ status: 503, code: "DB_ERROR", message: "The database did not answer. Has `npm run db:migrate` been run?" });
  }
}

const Del = z.object({ id: z.string().uuid() });

export async function DELETE(req: Request) {
  if (!process.env.PARTNER_DASHBOARD_TOKEN) return notFound();
  const o = checkOrigin(req.headers, process.env);
  if (o) return errorJson(o);
  if (!tokenOk(req.headers.get("x-dashboard-token"), process.env.PARTNER_DASHBOARD_TOKEN)) return errorJson({ status: 401, code: "BAD_TOKEN", message: "That code does not open the dashboard." });
  const q = Del.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!q.success || !dbConfigured()) return errorJson({ status: 400, code: "BAD_REQUEST", message: "Unknown enquiry." });
  try {
    return (await deleteEnquiry(q.data.id)) ? Response.json({ ok: true }) : errorJson({ status: 404, code: "NOT_FOUND", message: "Already deleted." });
  } catch {
    return errorJson({ status: 503, code: "DB_ERROR", message: "The database did not answer." });
  }
}
