"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  ChartOptions,
} from "chart.js";
import { Doughnut } from "react-chartjs-2";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { ArrowRight } from "lucide-react";

ChartJS.register(ArcElement, Tooltip, Legend);

interface FacilityStatusChartProps {
  goodCount?: number;
  minorDamageCount?: number;
  heavyDamageCount?: number;
  pendingReports?: number;
}

export function FacilityStatusChart({
  goodCount = 6,
  minorDamageCount = 2,
  heavyDamageCount = 1,
  pendingReports = 2,
}: FacilityStatusChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const total = goodCount + minorDamageCount + heavyDamageCount;
  const goodPct = total > 0 ? ((goodCount / total) * 100).toFixed(0) : "0";

  const data = {
    labels: ["Kondisi Baik", "Rusak Ringan", "Rusak Berat"],
    datasets: [
      {
        data: [goodCount, minorDamageCount, heavyDamageCount],
        backgroundColor: ["#3f3f46", "#d4d4d8", "#71717a"],
        borderWidth: 2,
        borderColor: "#ffffff",
        hoverOffset: 3,
      },
    ],
  };

  const options: ChartOptions<"doughnut"> = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "76%",
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#18181b",
        padding: 8,
        cornerRadius: 6,
        bodyFont: { size: 11 },
      },
    },
  };

  return (
    <Card className="col-span-1 flex flex-col justify-between">
      <CardHeader>
        <CardTitle>Kondisi Sarana &amp; Prasarana</CardTitle>
        <CardDescription>
          Audit kelayakan pada {total} unit fasilitas terdata.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-between gap-4">
        <div className="relative flex items-center justify-center h-44 w-full">
          {mounted ? (
            <Doughnut data={data} options={options} />
          ) : (
            <div className="h-36 w-36 rounded-full border-8 border-zinc-100 dark:border-zinc-800 animate-pulse" />
          )}
          <div className="absolute flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-semibold tabular-nums text-zinc-950 dark:text-zinc-50">
              {goodPct}%
            </span>
            <span className="text-[11px] text-zinc-500">Layak Pakai</span>
          </div>
        </div>

        {/* Clean tabular breakdown */}
        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800/70 text-center">
          <div>
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              <span className="h-2 w-2 rounded-full bg-zinc-700 dark:bg-zinc-300" />
              {goodCount}
            </div>
            <span className="text-[11px] text-zinc-500">Baik</span>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              <span className="h-2 w-2 rounded-full bg-zinc-300 dark:bg-zinc-600" />
              {minorDamageCount}
            </div>
            <span className="text-[11px] text-zinc-500">Ringan</span>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              <span className="h-2 w-2 rounded-full bg-zinc-500" />
              {heavyDamageCount}
            </div>
            <span className="text-[11px] text-zinc-500">Berat</span>
          </div>
        </div>

        {pendingReports > 0 && (
          <Link
            href="/data-center/facilities"
            className="flex items-center justify-between rounded-md border border-zinc-200 bg-zinc-50/80 px-3 py-2 text-xs text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300 dark:hover:bg-zinc-800 transition-colors"
          >
            <span className="tabular-nums">
              <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                {pendingReports}
              </strong>{" "}
              laporan menunggu tindak lanjut
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
