import { AlertTriangle, Check, Info, OctagonAlert } from "lucide-react";
import { cn } from "@/lib/cn";

type NoticeTone = "info" | "ok" | "warn" | "bad";
const N: Record<NoticeTone, { cls: string; ic: string; Icon: typeof Info }> = {
  info: { cls: "border-encre bg-sheet", ic: "text-encre", Icon: Info },
  ok: { cls: "border-ok bg-ok-bg", ic: "text-ok", Icon: Check },
  warn: { cls: "border-warn bg-warn-bg", ic: "text-warn", Icon: AlertTriangle },
  bad: { cls: "border-bad bg-bad-bg", ic: "text-bad", Icon: OctagonAlert },
};

/** A full notice: a bordered box with an icon, a title and words. Bad notices are announced at once. */
export function Notice({ tone = "info", title, children, className, action }: { tone?: NoticeTone; title: React.ReactNode; children?: React.ReactNode; className?: string; action?: React.ReactNode }) {
  const { cls, ic, Icon } = N[tone];
  return (
    <div role={tone === "bad" ? "alert" : "status"} className={cn("rounded-md border-2 p-4 sm:p-5", cls, className)}>
      <div className="flex gap-3">
        <Icon size={24} className={cn("mt-0.5 shrink-0", ic)} aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[18px] font-bold text-ink">{title}</p>
          {children && <div className="mt-1 text-[16px] text-ink-soft">{children}</div>}
          {action && <div className="mt-3">{action}</div>}
        </div>
      </div>
    </div>
  );
}
