/** French academic years roll over on 1 September. */
export function academicYear(todayIso: string): string {
  const [y, m] = todayIso.split("-").map(Number);
  return m >= 9 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

/** Normalise "2026/2027", "2026-27", "2026 - 2027" to "2026-2027". Returns null if not a year range. */
export function normaliseAcademicYear(raw: string): string | null {
  const m = raw.match(/(\d{4})\s*[-/–]\s*(\d{2,4})/);
  if (!m) return null;
  const start = Number(m[1]);
  let end = Number(m[2]);
  if (m[2].length === 2) end = Math.floor(start / 100) * 100 + end;
  if (end !== start + 1) return null;
  return `${start}-${end}`;
}
