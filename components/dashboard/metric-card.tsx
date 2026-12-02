import React from "react";
import { LucideIcon, ArrowUpRight, ArrowDownRight, MoreHorizontal } from "lucide-react";
import { Card, CardContent, cn } from "@/components/ui/card";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: string;
  isPositive?: boolean;
  subtitle?: string;
  icon: LucideIcon;
  badge?: string;
}

export function MetricCard({
  title,
  value,
  change,
  isPositive = true,
  subtitle,
  icon: Icon,
  badge,
}: MetricCardProps) {
  return (
    <Card className="hover:bg-white/75 dark:hover:bg-zinc-900/75">
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-900/5 text-zinc-700 dark:bg-white/10 dark:text-zinc-300">
              <Icon className="h-3.5 w-3.5" />
            </span>
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400 truncate">
              {title}
            </span>
          </div>
          <MoreHorizontal className="h-4 w-4 text-zinc-400 shrink-0" />
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <span className="text-2xl font-semibold tracking-tight tabular-nums text-zinc-950 dark:text-zinc-50">
            {value}
          </span>
          {badge && (
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
              {badge}
            </span>
          )}
        </div>

        {(change || subtitle) && (
          <div className="mt-3 flex items-center justify-between gap-2 pt-2.5 border-t border-zinc-200/60 dark:border-zinc-800/70 text-[11px]">
            {change ? (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 font-medium tabular-nums shrink-0",
                  isPositive
                    ? "text-zinc-700 dark:text-zinc-300"
                    : "text-rose-600 dark:text-rose-400"
                )}
              >
                {isPositive ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {change}
              </span>
            ) : (
              <span />
            )}
            {subtitle && (
              <span className="text-zinc-400 dark:text-zinc-500 truncate">
                {subtitle}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
