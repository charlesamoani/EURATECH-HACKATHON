import { cva, type VariantProps } from "class-variance-authority";

/** shadcn-style button recipe. Primary is Encre with white text. Never pink. */
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 font-bold rounded-[var(--radius-btn)] transition-[background,box-shadow,transform,color] duration-150 active:translate-y-px disabled:opacity-50 disabled:pointer-events-none min-h-11 select-none whitespace-nowrap",
  {
    variants: {
      variant: {
        primary: "bg-encre text-white shadow-[0_4px_0_var(--encre-deep)] hover:bg-[#2a3fe0] active:translate-y-[3px] active:shadow-[0_1px_0_var(--encre-deep)]",
        secondary: "bg-white text-nuit border-2 border-brume shadow-[0_3px_0_var(--brume)] hover:border-encre-clair active:translate-y-[2px] active:shadow-none",
        rouge: "bg-rouge text-white shadow-[0_4px_0_var(--rouge-deep)] hover:bg-[#f0101f] active:translate-y-[3px] active:shadow-[0_1px_0_var(--rouge-deep)]",
        ghost: "text-encre hover:bg-brume/70",
        dark: "bg-white text-nuit shadow-[0_4px_0_rgba(255,255,255,.35)] hover:bg-papier active:translate-y-[3px] active:shadow-none",
        outlineDark: "text-white border border-white/25 hover:bg-white/10",
      },
      size: {
        sm: "px-3 text-sm min-h-9",
        md: "px-4 text-[15px]",
        lg: "px-6 text-base min-h-13",
        icon: "w-11 px-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);
export type ButtonVariants = VariantProps<typeof buttonVariants>;
