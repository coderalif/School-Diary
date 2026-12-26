import * as React from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError, ...props }, ref) => (
    <textarea
      ref={ref}
      aria-invalid={hasError || undefined}
      className={cn(
        "flex min-h-[96px] w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm text-foreground",
        "placeholder:text-muted-foreground",
        "transition-all duration-150 resize-y",
        "hover:border-border-strong",
        "focus-visible:outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15",
        "disabled:cursor-not-allowed disabled:opacity-50",
        hasError && "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/15",
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";
