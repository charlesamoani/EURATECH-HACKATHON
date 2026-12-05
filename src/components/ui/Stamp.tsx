import { cn } from "@/lib/cn";

/**
 * The stamp: double border in encre, rotated -8 degrees, multiply blend.
 * Change `landKey` to make it land again (the element is re-mounted).
 */
export function Stamp({ children, landKey, size = "md", className, label }: { children: React.ReactNode; landKey?: string | number; size?: "sm" | "md" | "lg"; className?: string; label?: string }) {
  return (
    <span
      key={landKey}
      role={label ? "img" : undefined}
      aria-label={label}
      className={cn("stamp", landKey !== undefined && "anim-stamp", size === "sm" ? "text-[15px]" : size === "lg" ? "text-[40px]" : "text-[26px]", className)}
    >
      {children}
    </span>
  );
}
