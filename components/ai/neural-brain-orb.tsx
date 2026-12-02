"use client";

import React from "react";
import { cn } from "@/components/ui/card";

interface NeuralBrainOrbProps {
  size?: "sm" | "md" | "lg";
  thinking?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: "h-14 w-14",
  md: "h-24 w-24",
  lg: "h-36 w-36",
};

const NEURON_NODES = [
  { cx: 52, cy: 36, r: 2.6, delay: "0s" },
  { cx: 74, cy: 28, r: 3.1, delay: "0.3s" },
  { cx: 98, cy: 32, r: 2.6, delay: "0.6s" },
  { cx: 38, cy: 58, r: 2.8, delay: "0.2s" },
  { cx: 64, cy: 56, r: 3.5, delay: "0.5s" },
  { cx: 88, cy: 54, r: 3.2, delay: "0.8s" },
  { cx: 112, cy: 58, r: 2.8, delay: "1.1s" },
  { cx: 48, cy: 84, r: 2.6, delay: "0.4s" },
  { cx: 75, cy: 82, r: 3.6, delay: "0.1s" },
  { cx: 102, cy: 84, r: 2.7, delay: "0.7s" },
  { cx: 65, cy: 106, r: 2.5, delay: "0.9s" },
  { cx: 86, cy: 106, r: 2.5, delay: "1.2s" },
];

const SYNAPSE_PATHS = [
  "M52 36 C60 28, 68 30, 74 28",
  "M74 28 C84 26, 92 28, 98 32",
  "M52 36 C44 46, 40 52, 38 58",
  "M52 36 C58 46, 62 50, 64 56",
  "M74 28 C70 42, 66 48, 64 56",
  "M74 28 C82 40, 86 46, 88 54",
  "M98 32 C94 42, 90 48, 88 54",
  "M98 32 C106 44, 110 50, 112 58",
  "M38 58 C50 56, 56 56, 64 56",
  "M64 56 C76 54, 82 54, 88 54",
  "M88 54 C98 55, 106 56, 112 58",
  "M38 58 C42 70, 44 76, 48 84",
  "M64 56 C56 70, 52 76, 48 84",
  "M64 56 C69 68, 72 75, 75 82",
  "M88 54 C82 68, 78 75, 75 82",
  "M88 54 C94 68, 98 76, 102 84",
  "M112 58 C108 70, 105 76, 102 84",
  "M48 84 C56 94, 60 100, 65 106",
  "M75 82 C70 94, 68 100, 65 106",
  "M75 82 C80 94, 83 100, 86 106",
  "M102 84 C94 94, 90 100, 86 106",
];

export function NeuralBrainOrb({
  size = "md",
  thinking = false,
  className,
}: NeuralBrainOrbProps) {
  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center select-none shrink-0",
        SIZE_MAP[size],
        className
      )}
      aria-hidden="true"
    >
      {/* Ambient outer halo pulse */}
      <span
        className={cn(
          "absolute inset-2 rounded-full border border-indigo-400/35 dark:border-indigo-400/30 animate-halo-ring",
          thinking && "border-indigo-500/60"
        )}
      />
      <span
        className="absolute inset-0 rounded-full bg-indigo-500/10 dark:bg-indigo-500/15 blur-xl animate-brain-pulse"
      />

      {/* Neural Brain Cortex SVG */}
      <svg
        viewBox="0 0 150 140"
        className="relative h-full w-full overflow-visible drop-shadow-[0_2px_10px_rgba(79,70,229,0.18)] dark:drop-shadow-[0_2px_14px_rgba(99,102,241,0.32)]"
        fill="none"
      >
        <defs>
          <linearGradient id="brainStrokeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4f46e5" />
            <stop offset="50%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
          <radialGradient id="brainCoreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.28" />
            <stop offset="70%" stopColor="#4f46e5" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0" />
          </radialGradient>
          <clipPath id="brainClip">
            <path d="M75 20 C54 20, 42 30, 38 42 C28 45, 24 58, 28 70 C24 80, 30 94, 42 97 C46 108, 58 115, 72 114 L75 114 L78 114 C92 115, 104 108, 108 97 C120 94, 126 80, 122 70 C126 58, 122 45, 112 42 C108 30, 96 20, 75 20 Z" />
          </clipPath>
        </defs>

        {/* Orbital AI ring */}
        <circle
          cx="75"
          cy="68"
          r="58"
          stroke="url(#brainStrokeGrad)"
          strokeOpacity="0.22"
          strokeWidth="1"
          strokeDasharray="3 5"
        />

        {/* Core brain glow */}
        <circle cx="75" cy="68" r="48" fill="url(#brainCoreGlow)" className="animate-brain-pulse" />

        {/* Left & Right Brain Hemisphere Outer Silhouette */}
        <path
          d="M74 22 C54 22, 42 31, 39 43 C29 46, 25 58, 29 69 C25 79, 31 93, 43 96 C47 107, 59 113, 73 112 L74 22 Z"
          className="fill-indigo-50/75 dark:fill-indigo-950/35 stroke-indigo-500/70 dark:stroke-indigo-400/75"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M76 22 C96 22, 108 31, 111 43 C121 46, 125 58, 121 69 C125 79, 119 93, 107 96 C103 107, 91 113, 77 112 L76 22 Z"
          className="fill-indigo-50/75 dark:fill-indigo-950/35 stroke-indigo-500/70 dark:stroke-indigo-400/75"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {/* Cortical folds (gyri/sulci) */}
        <path
          d="M44 46 C52 44, 58 49, 55 56 M36 70 C45 68, 52 72, 49 79 M54 96 C60 92, 67 94, 68 101"
          className="stroke-indigo-400/45 dark:stroke-indigo-400/40"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M106 46 C98 44, 92 49, 95 56 M114 70 C105 68, 98 72, 101 79 M96 96 C90 92, 83 94, 82 101"
          className="stroke-indigo-400/45 dark:stroke-indigo-400/40"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Brainstem / AI bus */}
        <path
          d="M70 112 L70 124 M75 113 L75 128 M80 112 L80 124"
          stroke="url(#brainStrokeGrad)"
          strokeOpacity="0.55"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Scan beam inside brain clip */}
        <g clipPath="url(#brainClip)">
          <rect
            x="20"
            y="20"
            width="110"
            height="14"
            fill="url(#brainStrokeGrad)"
            fillOpacity="0.12"
            className="animate-scan-beam"
          />
        </g>

        {/* Static faint neural mesh */}
        {SYNAPSE_PATHS.map((d, idx) => (
          <path
            key={`mesh-${idx}`}
            d={d}
            className="stroke-indigo-300/60 dark:stroke-indigo-500/30"
            strokeWidth="1"
            strokeLinecap="round"
          />
        ))}

        {/* Animated synaptic impulses */}
        {SYNAPSE_PATHS.map((d, idx) => (
          <path
            key={`pulse-${idx}`}
            d={d}
            stroke="url(#brainStrokeGrad)"
            strokeWidth="1.4"
            strokeLinecap="round"
            className="animate-synapse-flow"
            style={{
              animationDuration: thinking ? "1.6s" : `${2.8 + (idx % 4) * 0.45}s`,
              animationDelay: `${(idx % 5) * 0.25}s`,
            }}
          />
        ))}

        {/* Synaptic Neuron Nodes */}
        {NEURON_NODES.map((node, idx) => (
          <g key={`node-${idx}`}>
            <circle
              cx={node.cx}
              cy={node.cy}
              r={node.r + 2.2}
              className="fill-indigo-500/20 dark:fill-indigo-400/25 animate-brain-pulse"
              style={{ animationDelay: node.delay }}
            />
            <circle
              cx={node.cx}
              cy={node.cy}
              r={node.r}
              className="fill-indigo-600 dark:fill-indigo-400 stroke-white dark:stroke-zinc-950"
              strokeWidth="1"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
