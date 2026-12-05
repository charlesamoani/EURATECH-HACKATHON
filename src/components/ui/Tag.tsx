import { AlertTriangle, Check, CircleHelp, Info, OctagonAlert } from "lucide-react";
import { cn } from "@/lib/cn";

export type Tone = "ok" | "warn" | "bad" | "info" | "neutral";

const TONE: Record<Tone, { cls: string; Icon: typeof Check }> = {
  ok: { cls: "bg-ok-bg text-ok border-ok", Icon: Check },
  warn: { cls: "bg-warn-bg text-warn border-warn", Icon: AlertTriangle },
  bad: { cls: "bg-bad-bg text-bad border-bad", Icon: OctagonAlert },
  info: { cls: "bg-sheet-back text-encre border-encre", Icon: Info },
  neutral: { cls: "bg-paper text-ink-mute border-rule", Icon: CircleHelp },
};

/** A status tag: always an icon and words, never colour alone. */
export function Tag({ tone, children, className, icon = true }: { tone: Tone; children: React.ReactNode; className?: string; icon?: boolean }) {
  const { cls, Icon } = TONE[tone];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[15px] font-bold leading-6", cls, className)}>
      {icon && <Icon size={15} strokeWidth={2.75} aria-hidden />}
      {children}
    </span>
  );
}
