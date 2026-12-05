/**
 * Circular step illustration: a tinted scene (sky gradient, soft hills, a sun
 * or moon, a few stars) with the step's pictogram on a paper tile. Original
 * SVG drawn for Cachet: no photos, no third-party artwork, nothing loaded.
 */
import { useId } from "react";
import type { PictogramName } from "@/lib/contracts";
import { Pictogram } from "@/components/Pictogram";
import { cn } from "@/lib/cn";

type Scene = { sky: [string, string]; hill: string; hill2: string; sun: string };

const BLEU: Scene = { sky: ["#3b4fe8", "#121f9e"], hill: "#0b1045", hill2: "#2236d1", sun: "#f5b301" };
const ROUGE: Scene = { sky: ["#ff5a5f", "#b8000c"], hill: "#6b0007", hill2: "#e1000f", sun: "#ffe08a" };
const OR: Scene = { sky: ["#ffd25e", "#f59e0b"], hill: "#0b1045", hill2: "#c98d00", sun: "#ffffff" };
const NUIT: Scene = { sky: ["#2a2f7a", "#0b1045"], hill: "#05082a", hill2: "#2236d1", sun: "#aab6ff" };
const VERT: Scene = { sky: ["#36b37e", "#18753c"], hill: "#0b3d22", hill2: "#1f8f4e", sun: "#fff4c2" };
const CIEL: Scene = { sky: ["#c9d2ff", "#7f8ff5"], hill: "#2236d1", hill2: "#aab6ff", sun: "#ffffff" };

const BY_ICON: Partial<Record<PictogramName, Scene>> = {
  document: BLEU,
  passport: NUIT,
  "id-card": NUIT,
  phone: CIEL,
  laptop: CIEL,
  building: BLEU,
  bank: VERT,
  euro: VERT,
  card: VERT,
  bus: ROUGE,
  plane: CIEL,
  "heart-health": ROUGE,
  house: OR,
  key: OR,
  clock: NUIT,
  calendar: ROUGE,
  stamp: ROUGE,
  question: CIEL,
  folder: OR,
  mail: BLEU,
  school: BLEU,
  people: OR,
  shield: NUIT,
  "hand-off": OR,
};

/** A deterministic sprinkle of stars from the icon name, so each step looks a little different. */
function seeded(name: string, n: number): number[] {
  let h = 2166136261;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    out.push(((h >>> 0) % 1000) / 1000);
  }
  return out;
}

export function StepArt({ icon, size, detour, muted, className }: { icon: PictogramName; size: number; detour?: boolean; muted?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  const s = detour ? OR : BY_ICON[icon] ?? BLEU;
  const r = seeded(icon, 8);
  const tile = size * 0.5;
  return (
    <span className={cn("relative block overflow-hidden rounded-full", muted && "grayscale-[85%] opacity-80", className)} style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 100 100" width={size} height={size} className="absolute inset-0">
        <defs>
          <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor={s.sky[0]} />
            <stop offset="1" stopColor={s.sky[1]} />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill={`url(#sky-${id})`} />
        <circle cx={22 + r[0] * 14} cy={24 + r[1] * 8} r="11" fill={s.sun} opacity="0.9" />
        <circle cx={22 + r[0] * 14} cy={24 + r[1] * 8} r="17" fill={s.sun} opacity="0.18" />
        {[2, 3, 4, 5].map((k, i) => (
          <circle key={k} cx={50 + r[k] * 44} cy={10 + r[(k + 3) % 8] * 26} r={i % 2 ? 1.1 : 1.6} fill="#fff" opacity="0.75" />
        ))}
        <path d={`M0 ${72 + r[6] * 6} Q 30 ${58 + r[7] * 6} 58 70 T 100 ${64 + r[2] * 6} V100 H0Z`} fill={s.hill2} opacity="0.85" />
        <path d={`M0 84 Q 40 ${72 + r[3] * 6} 100 ${82 + r[4] * 4} V100 H0Z`} fill={s.hill} opacity="0.9" />
      </svg>
      <span
        className="absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-[46%] place-items-center rounded-[28%] bg-white shadow-[0_6px_14px_-6px_rgba(11,16,69,.55)]"
        style={{ width: tile, height: tile }}
      >
        <Pictogram name={icon} size={tile * 0.78} />
      </span>
    </span>
  );
}
