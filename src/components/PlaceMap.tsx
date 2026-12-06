"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { fitZoom, project, type Place } from "@/lib/places/places";
import { useT } from "@/store/hooks";

/**
 * A small static map: Plan IGN tiles served through this site, numbered pins
 * matching the list. No map library and nothing loaded from another origin.
 */
export function PlaceMap({ places, origin, onPick }: { places: Place[]; origin?: { lat: number; lon: number }; onPick: (id: string) => void }) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const height = 340;
  const [zoomDelta, setZoomDelta] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pins = places.filter((p) => p.lat !== undefined && p.lon !== undefined) as (Place & { lat: number; lon: number })[];
  const pts = useMemo(() => [...pins.map((p) => ({ lat: p.lat, lon: p.lon })), ...(origin ? [origin] : [])], [pins, origin]);
  if (!pts.length) return null;

  const z = Math.max(3, Math.min(17, fitZoom(pts, width, height) + zoomDelta));
  const proj = pts.map((p) => project(p.lat, p.lon, z));
  const cx = (Math.min(...proj.map((p) => p.x)) + Math.max(...proj.map((p) => p.x))) / 2;
  const cy = (Math.min(...proj.map((p) => p.y)) + Math.max(...proj.map((p) => p.y))) / 2;
  const left = cx - width / 2;
  const top = cy - height / 2;
  const tiles: { x: number; y: number }[] = [];
  const max = 2 ** z;
  for (let tx = Math.floor(left / 256); tx <= Math.floor((left + width) / 256); tx++)
    for (let ty = Math.floor(top / 256); ty <= Math.floor((top + height) / 256); ty++) if (tx >= 0 && ty >= 0 && tx < max && ty < max) tiles.push({ x: tx, y: ty });

  const at = (lat: number, lon: number) => {
    const p = project(lat, lon, z);
    return { left: p.x - left, top: p.y - top };
  };

  return (
    <figure className="overflow-hidden rounded-[var(--radius-card)] border border-brume bg-papier">
      <div ref={box} className="relative w-full overflow-hidden" style={{ height }} role="group" aria-label={t("map.figure")}>
        {tiles.map(({ x, y }) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`${z}-${x}-${y}`}
            src={`/api/places/tile/${z}/${x}/${y}`}
            alt=""
            width={256}
            height={256}
            loading="lazy"
            className="absolute max-w-none select-none"
            style={{ left: x * 256 - left, top: y * 256 - top }}
          />
        ))}
        {origin && (
          <span className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-encre shadow" style={at(origin.lat, origin.lon)} aria-hidden />
        )}
        {pins.map((p) => {
          const n = places.indexOf(p) + 1;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onPick(p.id)}
              className="absolute grid size-7 -translate-x-1/2 -translate-y-full place-items-center rounded-full rounded-bl-none border-2 border-white bg-nuit text-xs font-bold text-white shadow-md hover:bg-encre focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-encre"
              style={at(p.lat, p.lon)}
              aria-label={t("map.pin", { n, name: p.name })}
            >
              {n}
            </button>
          );
        })}
        <div className="absolute right-2 top-2 flex flex-col overflow-hidden rounded-lg border border-brume bg-white shadow">
          <button type="button" onClick={() => setZoomDelta((d) => d + 1)} aria-label={t("map.zoomin")} className="grid size-9 place-items-center text-nuit hover:bg-papier">
            <Plus size={16} aria-hidden />
          </button>
          <button type="button" onClick={() => setZoomDelta((d) => d - 1)} aria-label={t("map.zoomout")} className="grid size-9 place-items-center border-t border-brume text-nuit hover:bg-papier">
            <Minus size={16} aria-hidden />
          </button>
        </div>
      </div>
      <figcaption className="px-3 py-1.5 text-xs text-none">{t("map.attrib")}</figcaption>
    </figure>
  );
}
