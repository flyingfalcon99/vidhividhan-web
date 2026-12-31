import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
  {
    variants: {
      variant: {
        saffron: "bg-saffron-soft text-saffron border border-saffron/20",
        trust: "bg-teal-soft text-teal-trust border border-teal-trust/20",
        neutral: "bg-sand text-ink-muted border border-sand-border",
        dark: "bg-ink text-canvas",
      },
    },
    defaultVariants: {
      variant: "saffron",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
