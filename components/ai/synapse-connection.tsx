"use client";

import React from "react";
import { cn } from "@/components/ui/card";

interface SynapseConnectionProps {
  className?: string;
}

export function SynapseConnection({ className }: SynapseConnectionProps) {
  return (
    <svg
      viewBox="0 0 320 60"
      className={cn("w-full h-12 overflow-visible pointer-events-none select-none", className)}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="synapseLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#6366f1" stopOpacity="0.1" />
          <stop offset="50%" stopColor="#6366f1" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      <path
        d="M 10 30 C 70 10, 110 50, 160 30 C 210 10, 250 50, 310 30"
        stroke="url(#synapseLineGrad)"
        strokeWidth="1.2"
        className="animate-synapse-flow"
      />
      <path
        d="M 10 42 C 80 55, 120 12, 180 36 C 230 52, 270 18, 310 22"
        stroke="url(#synapseLineGrad)"
        strokeWidth="1"
        strokeOpacity="0.6"
        className="animate-synapse-flow"
        style={{ animationDuration: "4.5s" }}
      />

      {[
        { x: 60, y: 24 },
        { x: 160, y: 30 },
        { x: 250, y: 36 },
      ].map((pt, i) => (
        <g key={i}>
          <circle
            cx={pt.x}
            cy={pt.y}
            r="5"
            className="fill-indigo-500/15 animate-brain-pulse"
            style={{ animationDelay: `${i * 0.4}s` }}
          />
          <circle
            cx={pt.x}
            cy={pt.y}
            r="2.2"
            className="fill-indigo-500 dark:fill-indigo-400"
          />
        </g>
      ))}
    </svg>
  );
}
