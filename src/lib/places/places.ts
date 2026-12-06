/**
 * Official services near a place. Data comes from the public directory of the
 * French administration (DILA, "L'annuaire de l'administration") and IGN
 * geocoding; nothing is typed in by hand. Pure helpers here; the fetches live
 * in the API routes so the browser only ever talks to this site.
 */
import type { UserCategory } from "../contracts";

export const PLACE_CATS = {
  prefecture: { pivots: ["prefecture", "sous_pref"], scope: "department" },
  france_services: { pivots: ["france_services"], scope: "department" },
  mairie: { pivots: ["mairie"], scope: "city" },
  caf: { pivots: ["caf"], scope: "department" },
  cpam: { pivots: ["cpam"], scope: "department" },
  france_travail: { pivots: ["france_travail"], scope: "department" },
  ofii: { pivots: ["ofii"], scope: "department" },
  urssaf: { pivots: ["urssaf"], scope: "department" },
  sip: { pivots: ["sip"], scope: "department" },
  crous: { pivots: ["crous"], scope: "department" },
  point_justice: { pivots: ["point_justice", "cdad", "mjd"], scope: "department" },
} as const;
export type PlaceCat = keyof typeof PLACE_CATS;
export const PLACE_CAT_IDS = Object.keys(PLACE_CATS) as PlaceCat[];

/** What to show first for each kind of person. They can switch any category on or off. */
export const DEFAULT_CATS: Record<UserCategory, PlaceCat[]> = {
  student: ["prefecture", "france_services", "caf", "cpam", "crous", "mairie"],
  employee: ["prefecture", "france_services", "cpam", "france_travail", "ofii", "sip"],
  family: ["prefecture", "france_services", "caf", "cpam", "ofii", "mairie"],
  entrepreneur: ["prefecture", "france_services", "urssaf", "sip", "ofii"],
  refugee: ["prefecture", "france_services", "point_justice", "ofii"],
  all: ["prefecture", "france_services", "mairie"],
};

export type Hours = { from: string; to: string; slots: [string, string][]; note?: string };

export type Place = {
  id: string;
  cat: PlaceCat;
  name: string;
  address: string;
  postcode: string;
  city: string;
  lat?: number;
  lon?: number;
  /** Straight-line distance from the searched place, in km. */
  km?: number;
  phone?: string;
  website?: string;
  hours: Hours[];
  hoursNote?: string;
  /** When the directory entry was last changed (YYYY-MM-DD). */
  updatedOn?: string;
  /** The entry on lannuaire.service-public.gouv.fr. */
  sourceUrl?: string;
};

export const DEP_RE = /^(\d{2}|2A|2B|97\d)$/;
export const CITY_RE = /^[0-9][0-9AB]\d{3}$/;

/** Fields requested from the directory. Never the named officials (affectation_personne). */
export const DIRECTORY_FIELDS = [
  "id",
  "nom",
  "pivot",
  "adresse",
  "telephone",
  "site_internet",
  "plage_ouverture",
  "commentaire_plage_ouverture",
  "url_service_public",
  "date_modification_datetime",
  "code_insee_commune",
].join(",");

/** The directory's query for one category, by department or by town. */
export function directoryWhere(cat: PlaceCat, dep: string, city?: string): string {
  const c = PLACE_CATS[cat];
  const pivots = c.pivots.map((p) => `pivot like "\\"${p}\\""`).join(" or ");
  const area = c.scope === "city" && city ? `code_insee_commune="${city}"` : `startswith(code_insee_commune,"${dep}")`;
  return `(${pivots}) and ${area}`;
}

function parseList(v: unknown): Record<string, unknown>[] {
  if (Array.isArray(v)) return v as Record<string, unknown>[];
  if (typeof v !== "string" || !v) return [];
  try {
    const j = JSON.parse(v);
    return Array.isArray(j) ? j : [];
  } catch {
    return [];
  }
}
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const hhmm = (v: unknown) => str(v).slice(0, 5);
const safeUrl = (v: string) => (/^https?:\/\/[^\s"'<>]+$/i.test(v) ? v : undefined);

export function parseHours(v: unknown): Hours[] {
  return parseList(v)
    .map((h) => {
      const slots: [string, string][] = [];
      if (hhmm(h.valeur_heure_debut_1) && hhmm(h.valeur_heure_fin_1)) slots.push([hhmm(h.valeur_heure_debut_1), hhmm(h.valeur_heure_fin_1)]);
      if (hhmm(h.valeur_heure_debut_2) && hhmm(h.valeur_heure_fin_2)) slots.push([hhmm(h.valeur_heure_debut_2), hhmm(h.valeur_heure_fin_2)]);
      return { from: str(h.nom_jour_debut), to: str(h.nom_jour_fin), slots, note: str(h.commentaire) || undefined };
    })
    .filter((h) => h.from && h.slots.length);
}

/** One directory record to a Place. Returns null when the record has no usable address. */
export function toPlace(r: Record<string, unknown>, cat: PlaceCat): Place | null {
  const addrs = parseList(r.adresse);
  const a = addrs.find((x) => str(x.type_adresse) === "Adresse") ?? addrs[0];
  if (!a) return null;
  const lat = Number(str(a.latitude));
  const lon = Number(str(a.longitude));
  const line = [str(a.complement1), str(a.complement2), str(a.numero_voie)].filter(Boolean).join(", ");
  const phone = str(parseList(r.telephone)[0]?.valeur) || undefined;
  const website = safeUrl(str(parseList(r.site_internet)[0]?.valeur));
  return {
    id: str(r.id),
    cat,
    name: str(r.nom),
    address: line,
    postcode: str(a.code_postal),
    city: str(a.nom_commune),
    lat: Number.isFinite(lat) && lat !== 0 ? lat : undefined,
    lon: Number.isFinite(lon) && lon !== 0 ? lon : undefined,
    phone,
    website,
    hours: parseHours(r.plage_ouverture),
    hoursNote: str(r.commentaire_plage_ouverture) || undefined,
    updatedOn: str(r.date_modification_datetime).slice(0, 10) || undefined,
    sourceUrl: safeUrl(str(r.url_service_public)),
  };
}

/** Great-circle distance in km. */
export function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Nearest first when we know where the person is; places without coordinates last. */
export function rankPlaces(places: Place[], origin?: { lat: number; lon: number }, perCat = 5): Place[] {
  const withKm = places.map((p) => (origin && p.lat !== undefined && p.lon !== undefined ? { ...p, km: Math.round(haversineKm(origin, { lat: p.lat, lon: p.lon }) * 10) / 10 } : p));
  withKm.sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity) || a.name.localeCompare(b.name));
  const count: Partial<Record<PlaceCat, number>> = {};
  return withKm.filter((p) => (count[p.cat] = (count[p.cat] ?? 0) + 1) <= perCat);
}

export const DAY_EN: Record<string, string> = {
  Lundi: "Monday",
  Mardi: "Tuesday",
  Mercredi: "Wednesday",
  Jeudi: "Thursday",
  Vendredi: "Friday",
  Samedi: "Saturday",
  Dimanche: "Sunday",
};

/** "Monday–Thursday 08:30–11:30, 13:30–16:00" */
export function formatHours(h: Hours, locale: "en" | "fr"): string {
  const d = (x: string) => (locale === "en" ? DAY_EN[x] ?? x : x);
  const days = h.from === h.to || !h.to ? d(h.from) : `${d(h.from)}–${d(h.to)}`;
  return `${days} ${h.slots.map(([a, b]) => `${a}–${b}`).join(", ")}`;
}

/* ---------- Map maths (Web Mercator, 256 px tiles) ---------- */

export function project(lat: number, lon: number, z: number): { x: number; y: number } {
  const s = 256 * 2 ** z;
  const r = (lat * Math.PI) / 180;
  return { x: ((lon + 180) / 360) * s, y: ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * s };
}

/** The highest zoom (up to 16) at which all points fit in the box, with a margin. */
export function fitZoom(points: { lat: number; lon: number }[], width: number, height: number, pad = 40): number {
  for (let z = 16; z >= 3; z--) {
    const xs = points.map((p) => project(p.lat, p.lon, z));
    const w = Math.max(...xs.map((p) => p.x)) - Math.min(...xs.map((p) => p.x));
    const h = Math.max(...xs.map((p) => p.y)) - Math.min(...xs.map((p) => p.y));
    if (w <= width - 2 * pad && h <= height - 2 * pad) return z;
  }
  return 3;
}

/** Walking or driving directions on OpenStreetMap: a plain link, nothing loaded in the page. */
export function directionsUrl(to: { lat: number; lon: number }, from?: { lat: number; lon: number }): string {
  if (from) return `https://www.openstreetmap.org/directions?route=${from.lat.toFixed(5)}%2C${from.lon.toFixed(5)}%3B${to.lat.toFixed(5)}%2C${to.lon.toFixed(5)}`;
  return `https://www.openstreetmap.org/?mlat=${to.lat.toFixed(5)}&mlon=${to.lon.toFixed(5)}#map=17/${to.lat.toFixed(5)}/${to.lon.toFixed(5)}`;
}
