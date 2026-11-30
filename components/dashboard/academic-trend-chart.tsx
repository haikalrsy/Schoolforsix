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
import { TrendingUp, Sparkles } from "lucide-react";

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

interface AcademicTrendChartProps {
  labels?: string[];
  mipaSeries?: number[];
  ipsSeries?: number[];
  targetBenchmark?: number[];
}

export function AcademicTrendChart({
  labels = ["Sem 1 22/23", "Sem 2 22/23", "Sem 1 23/24", "Sem 2 23/24", "Sem 1 24/25 (Kini)"],
  mipaSeries = [76.4, 77.8, 79.1, 81.3, 83.2],
  ipsSeries = [74.2, 75.1, 76.5, 78.0, 79.8],
  targetBenchmark = [75.0, 75.0, 75.0, 75.0, 75.0],
}: AcademicTrendChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const data = {
    labels,
    datasets: [
      {
        label: "Rata-rata MIPA",
        data: mipaSeries,
        borderColor: "#4f46e5", // Indigo 600
        backgroundColor: "rgba(79, 70, 229, 0.08)",
        fill: true,
        tension: 0.35,
        borderWidth: 2.5,
        pointBackgroundColor: "#4f46e5",
        pointBorderColor: "#ffffff",
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
      {
        label: "Rata-rata IPS",
        data: ipsSeries,
        borderColor: "#0284c7", // Sky 600
        backgroundColor: "rgba(2, 132, 199, 0.05)",
        fill: true,
        tension: 0.35,
        borderWidth: 2.5,
        pointBackgroundColor: "#0284c7",
        pointBorderColor: "#ffffff",
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
      {
        label: "Batas KKM Standar (75.0)",
        data: targetBenchmark,
        borderColor: "#f59e0b", // Amber 500
        borderDash: [5, 5],
        borderWidth: 1.5,
        pointRadius: 0,
        fill: false,
      },
    ],
  };

  const options: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top" as const,
        align: "end" as const,
        labels: {
          boxWidth: 10,
          boxHeight: 10,
          usePointStyle: true,
          font: { size: 11, weight: 500 },
          color: "#64748b",
        },
      },
      tooltip: {
        backgroundColor: "#0f172a",
        padding: 10,
        cornerRadius: 8,
        titleFont: { size: 12, weight: 600 },
        bodyFont: { size: 11 },
        callbacks: {
          label: (context) => ` ${context.dataset.label}: ${(context.parsed.y ?? 0).toFixed(1)} poin`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { size: 11 }, color: "#94a3b8" },
      },
      y: {
        min: 70,
        max: 90,
        grid: { color: "rgba(226, 232, 240, 0.6)" },
        ticks: { font: { size: 11 }, color: "#94a3b8", stepSize: 5 },
      },
    },
  };

  return (
    <Card className="col-span-1 lg:col-span-2">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <div className="flex items-center gap-2">
            <CardTitle>Tren Kinerja Nilai Akademik Antar-Semester</CardTitle>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <TrendingUp className="h-3 w-3" />
              +2.1% Peningkatan
            </span>
          </div>
          <CardDescription>
            Agregasi rata-rata nilai riil dari seluruh penilaian harian, UTS, dan UAS.
          </CardDescription>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-2.5 py-1 rounded-lg">
          <Sparkles className="h-3.5 w-3.5" />
          <span className="font-medium text-[11px]">Diverifikasi AI</span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full pt-2">
          {mounted ? (
            <Line data={data} options={options} />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xs text-slate-400">
              Memuat visualisasi grafik...
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
