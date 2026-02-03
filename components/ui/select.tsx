import * as React from "react";
import { cn } from "@/lib/utils";

const Select = React.forwardRef<HTMLSelectElement, React.ComponentProps<"select">>(
  ({ className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "flex h-11 w-full rounded-2xl border border-surface-border bg-surface px-4 text-sm text-foreground outline-none transition focus:border-foreground",
        className
      )}
      {...props}
    />
  )
);
Select.displayName = "Select";

export { Select };
