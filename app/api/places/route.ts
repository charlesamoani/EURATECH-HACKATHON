import { z } from "zod";
import { errorJson, guard } from "@/lib/guard";
import { CITY_RE, DEP_RE, DIRECTORY_FIELDS, PLACE_CAT_IDS, directoryWhere, rankPlaces, toPlace, type Place, type PlaceCat } from "@/lib/places/places";

const DIRECTORY = "https://api-lannuaire.service-public.gouv.fr/api/explore/v2.1/catalog/datasets/api-lannuaire-administration/records";

const Query = z.object({
  dep: z.string().regex(DEP_RE),
  city: z.string().regex(CITY_RE).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lon: z.coerce.number().min(-180).max(180).optional(),
  cats: z
    .string()
    .transform((s) => s.split(",").filter(Boolean))
    .pipe(z.array(z.enum(PLACE_CAT_IDS as [PlaceCat, ...PlaceCat[]])).min(1).max(PLACE_CAT_IDS.length)),
});

async function fetchCat(cat: PlaceCat, dep: string, city?: string): Promise<Place[]> {
  const url = new URL(DIRECTORY);
  url.searchParams.set("where", directoryWhere(cat, dep, city));
  url.searchParams.set("select", DIRECTORY_FIELDS);
  url.searchParams.set("limit", "100");
  const r = await fetch(url, { next: { revalidate: 21_600 }, signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(`directory ${r.status}`);
  const j = (await r.json()) as { results?: Record<string, unknown>[] };
  return (j.results ?? []).map((x) => toPlace(x, cat)).filter((p): p is Place => !!p);
}

/**
 * Official offices for a department (or a town, for town halls), from the public
 * directory. The search place is used for distances only and is never logged or stored.
 */
export async function GET(req: Request) {
  const g = await guard(req);
  if (g) return errorJson(g);
  const q = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!q.success) return errorJson({ status: 400, code: "BAD_REQUEST", message: "The search was not understood." });
  const { dep, city, lat, lon, cats } = q.data;
  const origin = lat !== undefined && lon !== undefined ? { lat, lon } : undefined;

  const settled = await Promise.allSettled(cats.map((c) => fetchCat(c, dep, city)));
  const failed = cats.filter((_, i) => settled[i].status === "rejected");
  const places = settled.flatMap((s) => (s.status === "fulfilled" ? s.value : []));
  if (failed.length === cats.length) {
    console.info(`[places] directory unavailable for ${failed.length} categories`);
    return errorJson({ status: 502, code: "UPSTREAM", message: "The official directory did not answer. Try again in a moment." });
  }
  const counts = Object.fromEntries(cats.map((c) => [c, places.filter((p) => p.cat === c).length]));
  return Response.json(
    { places: rankPlaces(places, origin), counts, failed, source: "https://lannuaire.service-public.gouv.fr" },
    { headers: { "cache-control": "private, max-age=600" } },
  );
}
