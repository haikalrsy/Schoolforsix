"use client";

import React, { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "./theme-provider";
import { cn } from "@/components/ui/card";

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export function ThemeToggle({ className, showLabel = false }: ThemeToggleProps) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : false;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Beralih ke Mode Terang (Light)" : "Beralih ke Mode Gelap (Dark)"}
      title={isDark ? "Mode Terang (Light)" : "Mode Gelap (Dark)"}
      className={cn(
        "group relative inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 transition-all duration-200 cursor-pointer active:scale-95",
        className
      )}
    >
      <span className="relative h-3.5 w-3.5 flex items-center justify-center overflow-hidden">
        <Sun
          className={cn(
            "h-3.5 w-3.5 text-amber-500 transition-all duration-300 absolute",
            isDark ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
          )}
        />
        <Moon
          className={cn(
            "h-3.5 w-3.5 text-indigo-400 transition-all duration-300 absolute",
            isDark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
          )}
        />
      </span>
      {showLabel && (
        <span className="text-[11px]">{isDark ? "Gelap" : "Terang"}</span>
      )}
    </button>
  );
}
