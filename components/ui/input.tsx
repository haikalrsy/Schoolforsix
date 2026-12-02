import * as React from "react";
import { cn } from "./card";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-8.5 w-full rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-950 shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-colors placeholder:text-zinc-400 focus-visible:outline-hidden focus-visible:border-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-900/10 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus-visible:border-zinc-600 dark:focus-visible:ring-zinc-100/10",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";
