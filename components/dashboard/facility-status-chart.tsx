"use client";

import React, { useEffect, useState } from "react";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  ChartOptions,
} from "chart.js";
import { Doughnut } from "react-chartjs-2";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Wrench, CheckCircle2, AlertTriangle, AlertOctagon } from "lucide-react";

ChartJS.register(ArcElement, Tooltip, Legend);

interface FacilityStatusChartProps {
  goodCount?: number;
  minorDamageCount?: number;
  heavyDamageCount?: number;
  pendingReports?: number;
}

export function FacilityStatusChart({
  goodCount = 84,
  minorDamageCount = 12,
  heavyDamageCount = 4,
  pendingReports = 3,
}: FacilityStatusChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const total = goodCount + minorDamageCount + heavyDamageCount;
  const goodPct = ((goodCount / total) * 100).toFixed(0);

  const data = {
    labels: ["Kondisi Baik", "Rusak Ringan", "Rusak Berat"],
    datasets: [
      {
        data: [goodCount, minorDamageCount, heavyDamageCount],
        backgroundColor: [
          "#10b981", // Emerald 500
          "#f59e0b", // Amber 500
          "#ef4444", // Rose 500
        ],
        borderWidth: 2,
        borderColor: "#ffffff",
        hoverOffset: 4,
      },
    ],
  };

  const options: ChartOptions<"doughnut"> = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "75%",
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: "#0f172a",
        padding: 8,
        cornerRadius: 6,
        bodyFont: { size: 11 },
      },
    },
  };

  return (
    <Card className="col-span-1">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle>Distribusi Kondisi Fasilitas</CardTitle>
          <Wrench className="h-4 w-4 text-slate-400" />
        </div>
        <CardDescription>
          Status 100 unit ruang, laboratorium, dan sarana prasarana sekolah.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="relative flex items-center justify-center h-48 w-full pt-1">
          {mounted ? (
            <Doughnut data={data} options={options} />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xs text-slate-400">
              Memuat grafik...
            </div>
          )}
          {/* Centered Statistic */}
          <div className="absolute flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {goodPct}%
            </span>
            <span className="text-[10px] text-slate-400 font-medium">Layak Pakai</span>
          </div>
        </div>

        {/* Breakdown Legend */}
        <div className="mt-4 grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-center">
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-semibold">
              <CheckCircle2 className="h-3 w-3" />
              <span>{goodCount}</span>
            </div>
            <span className="text-[10px] text-slate-400">Baik</span>
          </div>
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1 text-[11px] text-amber-600 font-semibold">
              <AlertTriangle className="h-3 w-3" />
              <span>{minorDamageCount}</span>
            </div>
            <span className="text-[10px] text-slate-400">Ringan</span>
          </div>
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1 text-[11px] text-rose-600 font-semibold">
              <AlertOctagon className="h-3 w-3" />
              <span>{heavyDamageCount}</span>
            </div>
            <span className="text-[10px] text-slate-400">Berat</span>
          </div>
        </div>

        {/* Action Alert if pending reports exist */}
        {pendingReports > 0 && (
          <div className="mt-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 p-2.5 flex items-center justify-between text-xs text-amber-800 dark:text-amber-300">
            <span className="text-[11px]">Ada {pendingReports} laporan kerusakan butuh tindakan</span>
            <span className="font-semibold underline text-[11px] cursor-pointer">Tinjau</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
