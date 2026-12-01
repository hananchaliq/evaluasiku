import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant =
  | "neutral"
  | "primary"
  | "accent"
  | "success"
  | "warning"
  | "danger";

const badgeVariants: Record<BadgeVariant, string> = {
  neutral: "bg-surface-muted text-text-muted border-border",
  primary: "bg-primary-soft text-primary-soft-text border-transparent",
  accent: "bg-accent-soft text-accent-soft-text border-transparent",
  success: "bg-success-soft text-success-soft-text border-transparent",
  warning: "bg-warning-soft text-warning-soft-text border-transparent",
  danger: "bg-danger-soft text-danger-soft-text border-transparent",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  className,
  variant = "neutral",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        badgeVariants[variant],
        className
      )}
      {...props}
    />
  );
}
