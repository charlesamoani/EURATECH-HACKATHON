import Link from "next/link";
import type { ComponentProps } from "react";
import { buttonVariants, type ButtonVariants } from "./button";
import { cn } from "@/lib/cn";

type Variant = NonNullable<ButtonVariants["variant"]>;
type Size = NonNullable<ButtonVariants["size"]>;

export function Button({ variant = "primary", size = "lg", className, type = "button", ...rest }: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...rest} />;
}

export function ButtonLink({ variant = "primary", size = "lg", className, ...rest }: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={cn(buttonVariants({ variant, size }), className)} {...rest} />;
}
