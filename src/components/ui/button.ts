import { cva, type VariantProps } from "class-variance-authority";

/** shadcn-style button recipe. Primary is Encre with white text. Never pink. */
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 font-semibold rounded-[var(--radius-btn)] transition-[background,box-shadow,transform,color] duration-150 active:translate-y-px disabled:opacity-50 disabled:pointer-events-none min-h-11 select-none whitespace-nowrap",
  {
    variants: {
      variant: {
        primary: "bg-encre text-white shadow-[0_1px_0_rgba(14,16,51,.25),0_6px_16px_-8px_rgba(43,47,204,.7)] hover:bg-[#2327b0]",
        secondary: "bg-white text-nuit border border-brume hover:border-encre-clair hover:bg-papier",
        ghost: "text-encre hover:bg-brume/70",
        dark: "bg-white text-nuit hover:bg-papier",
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
