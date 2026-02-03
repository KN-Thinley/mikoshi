import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        "flex h-8 w-full rounded-2xl border border-surface-border bg-surface px-4 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-foreground",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";

export { Input };
