import { cva, type VariantProps } from "class-variance-authority";

/**
 * Buttons (docs/design-system.md section 4). Rectangular, 4 px radius.
 * primary: encre fill, white 18 px bold, 56 px tall, 4 px encre-deep bottom border.
 * secondary: 2 px ink outline. quiet: text only, underline on hover.
 * Pink is never a button.
 */
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-sm font-bold select-none whitespace-nowrap transition-[background-color,border-color,color,transform] duration-[var(--dur-feedback)] disabled:pointer-events-none disabled:opacity-50 min-h-11",
  {
    variants: {
      variant: {
        primary: "bg-encre text-white border-b-4 border-encre-deep hover:bg-encre-deep active:translate-y-px active:border-b-2",
        secondary: "bg-sheet text-ink border-2 border-ink hover:bg-sheet-back active:translate-y-px",
        quiet: "text-encre underline-offset-4 hover:underline",
        danger: "bg-bad text-white border-b-4 border-ink hover:bg-ink active:translate-y-px",
        onDark: "bg-sheet text-ink border-b-4 border-rule hover:bg-sheet-back active:translate-y-px",
        outlineDark: "text-white border-2 border-on-dark-soft hover:bg-panel-dark",
        /** legacy name for quiet */
        ghost: "text-encre underline-offset-4 hover:underline",
        /** legacy name for onDark */
        dark: "bg-sheet text-ink border-b-4 border-rule hover:bg-sheet-back active:translate-y-px",
        /** legacy name for danger */
        rouge: "bg-bad text-white border-b-4 border-ink hover:bg-ink active:translate-y-px",
      },
      size: {
        sm: "min-h-11 px-3 text-[15px]",
        md: "min-h-12 px-5 text-[17px]",
        lg: "min-h-14 px-6 text-[18px]",
        icon: "size-11 px-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);
export type ButtonVariants = VariantProps<typeof buttonVariants>;
