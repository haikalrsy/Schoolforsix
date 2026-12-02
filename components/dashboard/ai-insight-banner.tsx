import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export interface InsightItem {
  id: string;
  category: "ACADEMIC" | "FACILITY" | "ACHIEVEMENT";
  severity: "INFO" | "WARNING" | "ACTION_REQUIRED";
  title: string;
  description: string;
  suggestedAction: string;
  evidenceCount: number;
  confidenceScore: number;
}

interface AiInsightBannerProps {
  insights?: InsightItem[];
}

export function AiInsightBanner({
  insights = [
    {
      id: "1",
      category: "ACADEMIC",
      severity: "WARNING",
      title: "Perbedaan Nilai Matematika Kelas XI-RPL-1 Terlalu Jauh",
      description:
        "Sebagian siswa sudah sangat paham, namun ada beberapa yang masih di bawah KKM 75 pada materi Matematika Kejuruan.",
      suggestedAction: "Adakan jam tambahan atau bimbingan kelompok kecil bersama guru Matematika.",
      evidenceCount: 32,
      confidenceScore: 0.94,
    },
    {
      id: "2",
      category: "FACILITY",
      severity: "ACTION_REQUIRED",
      title: "Laporan AC Rusak di Lab Komputer B Belum Ditangani",
      description:
        "Sudah ada 4 laporan masuk dalam 2 minggu terakhir tentang AC yang bocor dan ruangan panas menjelang ujian.",
      suggestedAction: "Minta teknisi sekolah segera mengecek mesin AC Lab Komputer B.",
      evidenceCount: 4,
      confidenceScore: 0.98,
    },
  ],
}: AiInsightBannerProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Hal Penting yang Perlu Diperhatikan
        </h2>
        <Link
          href="/insights"
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors"
        >
          <span>Lihat semua saran</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {insights.map((insight) => {
          const dotColor =
            insight.severity === "ACTION_REQUIRED"
              ? "bg-rose-500"
              : insight.severity === "WARNING"
              ? "bg-amber-500"
              : "bg-zinc-400";

          const severityLabel =
            insight.severity === "ACTION_REQUIRED"
              ? "Perlu Tindakan"
              : insight.severity === "WARNING"
              ? "Peringatan Pola"
              : "Informasi";

          return (
            <Card key={insight.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                      {severityLabel}
                    </span>
                    <span className="text-zinc-300 dark:text-zinc-700">·</span>
                    <span className="text-zinc-500">
                      {insight.category === "ACADEMIC" ? "Akademik" : "Sarpras"}
                    </span>
                  </div>
                  <span className="text-zinc-400 tabular-nums">
                    Keyakinan {(insight.confidenceScore * 100).toFixed(0)}%
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 leading-snug">
                    {insight.title}
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {insight.description}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800/70 text-xs">
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">
                    Saran:{" "}
                  </span>
                  <span className="text-zinc-600 dark:text-zinc-400">
                    {insight.suggestedAction}
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
