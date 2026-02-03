import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[120px] w-full rounded-2xl border border-surface-border bg-surface px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-foreground",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export { Textarea };
