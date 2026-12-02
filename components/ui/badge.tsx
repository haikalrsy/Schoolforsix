import * as React from "react";
import { cn } from "./card";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "success" | "warning" | "danger" | "outline" | "indigo";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  const variantStyles = {
    default:
      "bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-900",
    secondary:
      "bg-zinc-100 text-zinc-700 border border-zinc-200/70 dark:bg-zinc-800/80 dark:text-zinc-300 dark:border-zinc-700/60",
    success:
      "bg-emerald-50/80 text-emerald-700 border border-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/50",
    warning:
      "bg-amber-50/80 text-amber-700 border border-amber-200/70 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/50",
    danger:
      "bg-rose-50/80 text-rose-700 border border-rose-200/70 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/50",
    outline:
      "border border-zinc-200 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400",
    indigo:
      "bg-zinc-900/5 text-zinc-800 border border-zinc-300/80 dark:bg-white/10 dark:text-zinc-200 dark:border-white/15",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium leading-none tracking-tight transition-colors",
        variantStyles[variant],
        className
      )}
      {...props}
    />
  );
}
