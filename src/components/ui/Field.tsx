import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A form field: label above, hint under the label, a rectangular input with a heavy bottom border. */
export function Field({
  label,
  hint,
  error,
  className,
  inputClassName,
  trailing,
  ...input
}: ComponentProps<"input"> & { label: ReactNode; hint?: ReactNode; error?: ReactNode; inputClassName?: string; trailing?: ReactNode }) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={input.id ?? id} className="text-[17px] font-bold text-ink">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="text-[15px] text-ink-mute">
          {hint}
        </p>
      )}
      <div className="flex items-stretch">
        <input
          id={input.id ?? id}
          aria-describedby={[hintId, errId].filter(Boolean).join(" ") || undefined}
          aria-invalid={error ? true : undefined}
          className={cn(
            "min-h-14 w-full min-w-0 rounded-t-sm border-2 border-b-4 bg-sheet px-4 text-[18px] text-ink placeholder:text-ink-mute",
            error ? "border-bad" : "border-field-line border-b-ink focus:border-encre",
            inputClassName,
          )}
          {...input}
        />
        {trailing}
      </div>
      {error && (
        <p id={errId} className="text-[15px] font-semibold text-bad" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
