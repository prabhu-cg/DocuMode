import type * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "focus-ring pressable inline-flex shrink-0 items-center justify-center gap-2 rounded-pill border border-transparent text-body font-semibold whitespace-nowrap [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // One filled primary per view.
        default: "bg-primary text-primary-foreground hover:bg-primary-hover",
        outline: "border-border-strong bg-background text-foreground hover:bg-muted",
        secondary: "bg-secondary text-secondary-foreground hover:border-border-strong",
        ghost: "text-foreground hover:bg-muted",
        // Destructive is an outline with red text, never a solid red block.
        destructive:
          "border-border-strong bg-background text-destructive hover:bg-destructive-soft",
        link: "text-primary-text underline underline-offset-4",
      },
      size: {
        xs: "h-control-xs px-3 text-label",
        sm: "h-control-sm px-4",
        default: "h-control px-5",
        lg: "h-control-lg px-7",
        icon: "size-control",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  type,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      type={asChild ? type : (type ?? "button")}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
