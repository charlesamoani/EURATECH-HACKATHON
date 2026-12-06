import { z } from "zod";
import { errorJson, guard } from "@/lib/guard";

const IGN = "https://data.geopf.fr/geocodage";

const Query = z.union([
  z.object({ q: z.string().trim().min(2).max(80) }),
  z.object({ lat: z.coerce.number().min(-90).max(90), lon: z.coerce.number().min(-180).max(180) }),
]);

type Feature = { geometry?: { coordinates?: [number, number] }; properties?: Record<string, unknown> };

export type GeoResult = { label: string; city: string; postcode: string; citycode: string; depcode: string; lat: number; lon: number };

function toResult(f: Feature): GeoResult | null {
  const p = f.properties ?? {};
  const [lon, lat] = f.geometry?.coordinates ?? [];
  const s = (k: string) => (typeof p[k] === "string" ? (p[k] as string) : "");
  const depcode = s("depcode") || s("context").split(",")[0].trim();
  if (!s("citycode") || !depcode || typeof lat !== "number" || typeof lon !== "number") return null;
  return { label: s("type") === "municipality" ? `${s("city")} (${s("postcode")})` : s("label"), city: s("city"), postcode: s("postcode"), citycode: s("citycode"), depcode, lat, lon };
}

/**
 * A town or postcode to coordinates, or the reverse for "use my location", through the
 * national geocoder (IGN). The browser asks this site only; nothing is logged or stored.
 */
export async function GET(req: Request) {
  const g = await guard(req);
  if (g) return errorJson(g);
  const q = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!q.success) return errorJson({ status: 400, code: "BAD_REQUEST", message: "Type a town or a postcode." });
  const url =
    "q" in q.data
      ? `${IGN}/search?${new URLSearchParams({ q: q.data.q, type: "municipality", limit: "5" })}`
      : `${IGN}/reverse?${new URLSearchParams({ lat: String(q.data.lat), lon: String(q.data.lon), limit: "1", index: "address" })}`;
  try {
    const r = await fetch(url, { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(8_000) });
    if (!r.ok) throw new Error(String(r.status));
    const j = (await r.json()) as { features?: Feature[] };
    const results = (j.features ?? []).map(toResult).filter((x): x is GeoResult => !!x);
    return Response.json({ results }, { headers: { "cache-control": "private, max-age=3600" } });
  } catch {
    return errorJson({ status: 502, code: "UPSTREAM", message: "The national geocoder did not answer. Try again in a moment." });
  }
}
