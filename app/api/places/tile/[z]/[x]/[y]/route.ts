import { checkOrigin, checkTileRate, errorJson } from "@/lib/guard";

const WMTS = "https://data.geopf.fr/wmts";

/**
 * Map tiles (Plan IGN) served through this site, so the page loads nothing from
 * another origin. The origin is checked and a loose per-IP limit applies: a map view needs a dozen tiles at once.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/places/tile/[z]/[x]/[y]">) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const bad = checkOrigin(req.headers, process.env) ?? checkTileRate(ip);
  if (bad) return errorJson(bad);
  const { z, x, y } = await ctx.params;
  const [zi, xi, yi] = [z, x, y].map((v) => Number(v));
  const max = 2 ** zi;
  if (![zi, xi, yi].every(Number.isInteger) || zi < 3 || zi > 17 || xi < 0 || yi < 0 || xi >= max || yi >= max) {
    return errorJson({ status: 400, code: "BAD_REQUEST", message: "No such tile." });
  }
  const params = new URLSearchParams({
    SERVICE: "WMTS",
    REQUEST: "GetTile",
    VERSION: "1.0.0",
    LAYER: "GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2",
    STYLE: "normal",
    TILEMATRIXSET: "PM",
    TILEMATRIX: String(zi),
    TILEROW: String(yi),
    TILECOL: String(xi),
    FORMAT: "image/png",
  });
  try {
    const r = await fetch(`${WMTS}?${params}`, { next: { revalidate: 604_800 }, signal: AbortSignal.timeout(8_000) });
    if (!r.ok || !r.headers.get("content-type")?.startsWith("image/")) throw new Error(String(r.status));
    return new Response(await r.arrayBuffer(), { headers: { "content-type": "image/png", "cache-control": "public, max-age=604800, immutable" } });
  } catch {
    return errorJson({ status: 502, code: "UPSTREAM", message: "Map tile unavailable." });
  }
}
