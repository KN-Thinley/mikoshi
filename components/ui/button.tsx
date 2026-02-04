import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant =
  | "default"
  | "accent"
  | "secondary"
  | "outline"
  | "ghost"
  | "destructive";
type ButtonSize = "default" | "sm" | "lg" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  default:
    "bg-foreground text-background hover:opacity-90 border border-transparent",
  accent:
    "bg-accent text-background hover:opacity-90 border border-transparent",
  secondary:
    "bg-surface-strong text-foreground border border-surface-border hover:bg-surface",
  outline:
    "bg-transparent text-foreground border border-surface-border hover:bg-surface-strong",
  ghost: "bg-transparent text-foreground hover:bg-surface-strong",
  destructive:
    "bg-transparent text-red-500 hover:bg-red-500 border border-red-400 hover:text-white",
};

const sizeClasses: Record<ButtonSize, string> = {
  default: "h-10 px-5 text-xs  ",
  sm: "h-9 px-2 text-[10px]  ",
  lg: "h-11 px-6 text-sm  ",
  icon: "h-10 w-10",
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center rounded-lg border-gray-300 border font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 disabled:pointer-events-none disabled:opacity-50",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
