import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: "neutral" | "accent" | "success" | "warning";
}

const toneClasses: Record<NonNullable<BadgeProps["tone"]>, string> = {
  neutral: "border-surface-border text-muted",
  accent: "border-accent/40 bg-accent-soft text-foreground",
  success: "border-success/30 bg-success/10 text-success",
  warning: "border-warning/30 bg-warning/10 text-warning",
};

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, tone = "neutral", ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.3em]",
        toneClasses[tone],
        className
      )}
      {...props}
    />
  )
);
Badge.displayName = "Badge";

export { Badge };
