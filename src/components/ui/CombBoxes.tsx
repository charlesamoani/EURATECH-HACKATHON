import { cn } from "@/lib/cn";

/**
 * A word written into comb boxes, one letter per 30 by 40 px cell, as on a paper form.
 * Screen readers get the word once; the cells are decoration.
 */
export function CombBoxes({ text, cells, className }: { text: string; cells?: number; className?: string }) {
  const letters = [...text.toUpperCase()];
  const n = Math.max(cells ?? letters.length, letters.length);
  return (
    <span className={cn("block", className)}>
      <span className="sr-only">{text}</span>
      <span className="comb" aria-hidden>
        {Array.from({ length: n }, (_, i) => (
          <span key={i}>{letters[i] === " " ? "" : letters[i] ?? ""}</span>
        ))}
      </span>
    </span>
  );
}
