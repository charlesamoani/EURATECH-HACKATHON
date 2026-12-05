import { cn } from "@/lib/cn";

/** A callout with a heavy left rule: "Why this is here for you", "Check the official page"... */
export function Callout({ title, children, className, tone = "encre", icon }: { title: React.ReactNode; children: React.ReactNode; className?: string; tone?: "encre" | "ink" | "warn"; icon?: React.ReactNode }) {
  return (
    <section className={cn("border-l-4 bg-sheet py-3 pl-4 pr-4", tone === "encre" ? "border-encre" : tone === "warn" ? "border-warn" : "border-ink", className)}>
      <h3 className="flex items-center gap-2 font-sans text-[17px] font-bold tracking-normal text-ink">
        {icon}
        {title}
      </h3>
      <div className="mt-1.5 text-[16px] text-ink-soft">{children}</div>
    </section>
  );
}
