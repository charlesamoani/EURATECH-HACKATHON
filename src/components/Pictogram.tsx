/**
 * Original two-colour line pictograms (Nuit stroke, EncreClair fill accents).
 * Drawn for Cachet; no third-party artwork.
 */
import type { PictogramName } from "@/lib/contracts";
import type { ReactNode } from "react";

const A = "var(--on-dark-soft)"; // accent fill

const shapes: Record<PictogramName, ReactNode> = {
  document: (
    <>
      <path d="M12 5h17l9 9v29H12z" fill={A} fillOpacity=".45" />
      <path d="M12 5h17l9 9v29H12z M29 5v9h9" />
      <path d="M18 22h14M18 28h14M18 34h9" />
    </>
  ),
  passport: (
    <>
      <rect x="11" y="5" width="26" height="38" rx="3" fill={A} fillOpacity=".45" />
      <rect x="11" y="5" width="26" height="38" rx="3" />
      <circle cx="24" cy="20" r="6.5" />
      <path d="M17.5 20h13M24 13.5c-3 4-3 9 0 13M24 13.5c3 4 3 9 0 13M18 34h12" />
    </>
  ),
  phone: (
    <>
      <rect x="14" y="4" width="20" height="40" rx="4" fill={A} fillOpacity=".45" />
      <rect x="14" y="4" width="20" height="40" rx="4" />
      <path d="M21 9h6M22 38h4" />
    </>
  ),
  building: (
    <>
      <path d="M6 18 24 7l18 11z" fill={A} fillOpacity=".6" />
      <path d="M6 18 24 7l18 11zM8 42h32M10 22v16M18 22v16M30 22v16M38 22v16M7 38h34" />
    </>
  ),
  bank: (
    <>
      <path d="M6 17 24 7l18 10z" fill={A} fillOpacity=".6" />
      <path d="M6 17 24 7l18 10zM8 42h32M11 21v15M19 21v15M29 21v15M37 21v15M7 36h34" />
      <circle cx="24" cy="13.5" r="1.6" />
    </>
  ),
  bus: (
    <>
      <rect x="9" y="6" width="30" height="31" rx="5" fill={A} fillOpacity=".45" />
      <rect x="9" y="6" width="30" height="31" rx="5" />
      <path d="M9 23h30M13 11h22M14 37v5M34 37v5" />
      <circle cx="15" cy="30" r="1.8" />
      <circle cx="33" cy="30" r="1.8" />
    </>
  ),
  "heart-health": (
    <>
      <path d="M24 41S7 31 7 18a9 9 0 0 1 17-4 9 9 0 0 1 17 4c0 13-17 23-17 23z" fill={A} fillOpacity=".5" />
      <path d="M24 41S7 31 7 18a9 9 0 0 1 17-4 9 9 0 0 1 17 4c0 13-17 23-17 23z" />
      <path d="M24 19v11M18.5 24.5h11" />
    </>
  ),
  house: (
    <>
      <path d="M9 21 24 8l15 13v21H9z" fill={A} fillOpacity=".45" />
      <path d="M6 23 24 7l18 16M10 20v22h28V20" />
      <path d="M20 42V30h8v12" />
    </>
  ),
  clock: (
    <>
      <circle cx="24" cy="24" r="17" fill={A} fillOpacity=".45" />
      <circle cx="24" cy="24" r="17" />
      <path d="M24 13v11l7 5" />
    </>
  ),
  euro: (
    <>
      <circle cx="24" cy="24" r="17" fill={A} fillOpacity=".45" />
      <circle cx="24" cy="24" r="17" />
      <path d="M30 16.5a9 9 0 1 0 0 15M14 21.5h12M14 26.5h12" />
    </>
  ),
  stamp: (
    <>
      <path d="M8 34h32v6H8z" fill={A} fillOpacity=".6" />
      <path d="M8 34h32v6H8zM18 34v-7c-3-2-4-5-4-8a10 10 0 0 1 20 0c0 3-1 6-4 8v7" />
      <path d="M11 44h26" />
    </>
  ),
  question: (
    <>
      <circle cx="24" cy="24" r="17" fill={A} fillOpacity=".45" />
      <circle cx="24" cy="24" r="17" />
      <path d="M18.5 19a5.5 5.5 0 1 1 8 4.9c-1.6.8-2.5 2-2.5 3.6V29" />
      <circle cx="24" cy="34" r="1.6" />
    </>
  ),
  folder: (
    <>
      <path d="M5 14h14l4 4h20v22H5z" fill={A} fillOpacity=".45" />
      <path d="M5 10h13l4 4h21v26H5z M5 18h38" />
    </>
  ),
  calendar: (
    <>
      <rect x="7" y="10" width="34" height="31" rx="3" fill={A} fillOpacity=".45" />
      <rect x="7" y="10" width="34" height="31" rx="3" />
      <path d="M7 18h34M15 6v8M33 6v8M14 25h4M22 25h4M30 25h4M14 32h4M22 32h4" />
    </>
  ),
  card: (
    <>
      <rect x="5" y="11" width="38" height="26" rx="3.5" fill={A} fillOpacity=".45" />
      <rect x="5" y="11" width="38" height="26" rx="3.5" />
      <path d="M5 18h38M11 30h10" />
    </>
  ),
  mail: (
    <>
      <rect x="5" y="11" width="38" height="26" rx="3" fill={A} fillOpacity=".45" />
      <rect x="5" y="11" width="38" height="26" rx="3" />
      <path d="m6 13 18 13 18-13" />
    </>
  ),
  school: (
    <>
      <path d="m4 18 20-9 20 9-20 9z" fill={A} fillOpacity=".6" />
      <path d="m4 18 20-9 20 9-20 9zM12 22v10c0 3 5 6 12 6s12-3 12-6V22M44 18v12" />
    </>
  ),
  laptop: (
    <>
      <rect x="10" y="10" width="28" height="20" rx="2" fill={A} fillOpacity=".45" />
      <rect x="10" y="10" width="28" height="20" rx="2" />
      <path d="M5 36h38l-3 4H8z" />
    </>
  ),
  key: (
    <>
      <circle cx="16" cy="24" r="8" fill={A} fillOpacity=".5" />
      <circle cx="16" cy="24" r="8" />
      <path d="M24 24h18M36 24v6M41 24v5" />
    </>
  ),
  people: (
    <>
      <circle cx="17" cy="16" r="6" fill={A} fillOpacity=".5" />
      <circle cx="17" cy="16" r="6" />
      <path d="M5 40c0-7 5-12 12-12s12 5 12 12" />
      <circle cx="33" cy="18" r="5" />
      <path d="M31 28c7 0 12 4 12 11" />
    </>
  ),
  "id-card": (
    <>
      <rect x="5" y="10" width="38" height="28" rx="3.5" fill={A} fillOpacity=".45" />
      <rect x="5" y="10" width="38" height="28" rx="3.5" />
      <circle cx="17" cy="22" r="4" />
      <path d="M10 32c1-4 4-5 7-5s6 1 7 5M28 20h10M28 26h10M28 32h6" />
    </>
  ),
  plane: (
    <>
      <path d="M21 10c0-3 1.5-5 3-5s3 2 3 5v9l15 8v4l-15-4v8l4 3v3l-7-2-7 2v-3l4-3v-8L6 31v-4l15-8z" fill={A} fillOpacity=".5" />
      <path d="M21 10c0-3 1.5-5 3-5s3 2 3 5v9l15 8v4l-15-4v8l4 3v3l-7-2-7 2v-3l4-3v-8L6 31v-4l15-8z" />
    </>
  ),
  shield: (
    <>
      <path d="M24 5 9 11v11c0 10 6 17 15 21 9-4 15-11 15-21V11z" fill={A} fillOpacity=".45" />
      <path d="M24 5 9 11v11c0 10 6 17 15 21 9-4 15-11 15-21V11z" />
      <path d="m17 24 5 5 9-10" />
    </>
  ),
  "hand-off": (
    <>
      <circle cx="13" cy="12" r="5" fill={A} fillOpacity=".5" />
      <circle cx="13" cy="12" r="5" />
      <circle cx="35" cy="12" r="5" />
      <path d="M4 32c0-6 4-10 9-10s9 4 9 10M26 32c0-6 4-10 9-10s9 4 9 10M16 40h16m-4-4 4 4-4 4" />
    </>
  ),
};

export function Pictogram({ name, size = 48, className = "", title }: { name: PictogramName; size?: number; className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="none"
      stroke="var(--ink)"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {shapes[name]}
    </svg>
  );
}
