"use client";

import React, { useEffect, useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartOptions,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

type GradeCategory = "ALL" | "10" | "11" | "12";

interface AcademicTrendChartProps {
  labels?: string[];
  mipaSeries?: number[];
  ipsSeries?: number[];
  targetBenchmark?: number[];
}

const GRADE_TREND_SERIES: Record<
  GradeCategory,
  { labelA: string; dataA: number[]; labelB: string; dataB: number[]; subtitle: string }
> = {
  ALL: {
    labelA: "RPL & DKV",
    dataA: [76.4, 77.8, 79.1, 81.3, 83.2],
    labelB: "BR, MP & AK",
    dataB: [74.2, 75.1, 76.5, 78.0, 79.8],
    subtitle: "Rata-rata nilai seluruh tingkat kelas dibandingkan standar KKM (75.0)",
  },
  "10": {
    labelA: "Kelas X (RPL & DKV)",
    dataA: [75.0, 76.4, 78.2, 79.8, 82.1],
    labelB: "Kelas X (BR, MP & AK)",
    dataB: [73.8, 74.9, 76.1, 77.6, 80.2],
    subtitle: "Tren khusus Kelas X (Fase E) — 5 semester terakhir",
  },
  "11": {
    labelA: "Kelas XI (RPL & DKV)",
    dataA: [76.2, 77.5, 78.9, 80.4, 81.9],
    labelB: "Kelas XI (BR, MP & AK)",
    dataB: [74.5, 75.3, 76.8, 78.2, 79.4],
    subtitle: "Tren khusus Kelas XI — 5 semester terakhir",
  },
  "12": {
    labelA: "Kelas XII (RPL & DKV)",
    dataA: [78.1, 79.6, 81.4, 83.8, 86.4],
    labelB: "Kelas XII (BR, MP & AK)",
    dataB: [75.8, 77.0, 78.9, 81.5, 84.6],
    subtitle: "Tren khusus Kelas XII — persiapan UKK & SNBT",
  },
};

export function AcademicTrendChart({
  labels = ["Sem 1", "Sem 2", "Sem 3", "Sem 4", "Sem 5"],
  mipaSeries,
  ipsSeries,
  targetBenchmark = [75.0, 75.0, 75.0, 75.0, 75.0],
}: AcademicTrendChartProps) {
  const [mounted, setMounted] = useState(false);
  const [gradeCategory, setGradeCategory] = useState<GradeCategory>("ALL");

  useEffect(() => {
    setMounted(true);
  }, []);

  const selected = GRADE_TREND_SERIES[gradeCategory];
  const seriesA = gradeCategory === "ALL" && mipaSeries ? mipaSeries : selected.dataA;
  const seriesB = gradeCategory === "ALL" && ipsSeries ? ipsSeries : selected.dataB;

  const latestVal = seriesA[seriesA.length - 1] ?? 0;
  const prevVal = seriesA[seriesA.length - 2] ?? latestVal;
  const delta = latestVal - prevVal;

  const data = {
    labels,
    datasets: [
      {
        label: selected.labelA,
        data: seriesA,
        borderColor: "#18181b",
        backgroundColor: "rgba(24, 24, 27, 0.06)",
        fill: true,
        tension: 0.3,
        borderWidth: 2,
        pointBackgroundColor: "#18181b",
        pointBorderColor: "#ffffff",
        pointBorderWidth: 1.5,
        pointRadius: 3.5,
        pointHoverRadius: 5,
      },
      {
        label: selected.labelB,
        data: seriesB,
        borderColor: "#a1a1aa",
        backgroundColor: "rgba(161, 161, 170, 0.04)",
        fill: false,
        tension: 0.3,
        borderWidth: 2,
        pointBackgroundColor: "#a1a1aa",
        pointBorderColor: "#ffffff",
        pointBorderWidth: 1.5,
        pointRadius: 3.5,
        pointHoverRadius: 5,
      },
      {
        label: "Standar KKM (75)",
        data: targetBenchmark,
        borderColor: "#a1a1aa",
        borderDash: [4, 4],
        borderWidth: 1.25,
        pointRadius: 0,
        fill: false,
      },
    ],
  };

  const options: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: "index",
      intersect: false,
    },
    plugins: {
      legend: {
        position: "top",
        align: "end",
        labels: {
          boxWidth: 8,
          boxHeight: 8,
          usePointStyle: true,
          pointStyle: "circle",
          padding: 14,
          color: "#71717a",
          font: { size: 11, weight: 500 },
        },
      },
      tooltip: {
        backgroundColor: "#18181b",
        titleColor: "#fafafa",
        bodyColor: "#e4e4e7",
        borderColor: "#27272a",
        borderWidth: 1,
        padding: 10,
        cornerRadius: 6,
        displayColors: true,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { color: "#71717a", font: { size: 11 } },
      },
      y: {
        min: 68,
        max: 92,
        border: { display: false },
        grid: { color: "rgba(161, 161, 170, 0.14)" },
        ticks: {
          stepSize: 4,
          color: "#71717a",
          font: { size: 11 },
        },
      },
    },
  };

  return (
    <Card className="col-span-1 lg:col-span-2 flex flex-col">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <CardTitle>Tren Rata-rata Nilai per Tingkat Kelas</CardTitle>
          <CardDescription>{selected.subtitle}</CardDescription>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-lg border border-zinc-200/80 dark:border-white/10 bg-zinc-50/80 dark:bg-zinc-800/60 p-0.5 text-[11px]">
            {(
              [
                { id: "ALL", label: "Semua" },
                { id: "10", label: "Kelas X" },
                { id: "11", label: "Kelas XI" },
                { id: "12", label: "Kelas XII" },
              ] as { id: GradeCategory; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGradeCategory(tab.id)}
                className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  gradeCategory === tab.id
                    ? "bg-white text-zinc-950 shadow-xs dark:bg-zinc-900 dark:text-zinc-50"
                    : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md dark:bg-emerald-950/60 dark:text-emerald-300 tabular-nums">
            {delta >= 0 ? "+" : ""}
            {delta.toFixed(1)} poin
          </span>
        </div>
      </CardHeader>
      <CardContent className="flex-1 min-h-[260px]">
        {mounted ? (
          <Line data={data} options={options} />
        ) : (
          <div className="h-[260px] w-full animate-pulse rounded-md bg-zinc-100 dark:bg-zinc-800/40" />
        )}
      </CardContent>
    </Card>
  );
}
