import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";
const variants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full font-semibold transition duration-200 active:scale-95 disabled:opacity-50 disabled:pointer-events-none [&_svg]:size-5",
  {
    variants: {
      variant: {
        primary: "px-6 py-4 bg-primary text-paper hover:brightness-110",
        outline: "border border-line bg-paper px-5 hover:bg-soft",
        ghost: "min-w-11 hover:bg-soft",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);
export function Button({
  asChild,
  variant,
  className,
  ...props
}: ComponentProps<"button"> &
  VariantProps<typeof variants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(variants({ variant }), className)} {...props} />;
}
