import React from "react";
import { Sparkles, ArrowRight, AlertCircle, Info, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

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
      title: "Penurunan Konsistensi Nilai Matematika Kelas XI-IPA-2",
      description:
        "Ditemukan deviasi standar penilaian harian sebesar 14.2 poin (2.1x lebih tinggi dari rerata angkatan). 8 dari 32 siswa mencatatkan penurunan >15 poin pada materi Kalkulus.",
      suggestedAction: "Jadwalkan sesi klinik bimbingan remedial bersama guru pengampu bidang studi.",
      evidenceCount: 32,
      confidenceScore: 0.94,
    },
    {
      id: "2",
      category: "FACILITY",
      severity: "ACTION_REQUIRED",
      title: "Anomali Frekuensi Laporan AC di Laboratorium Komputer B",
      description:
        "Terdeteksi 4 laporan pending dalam 14 hari terakhir terkait pendingin ruangan yang mati. Tingkat urgensi dinilai tinggi karena jadwal asesmen berbasis komputer pekan depan.",
      suggestedAction: "Tugaskan tim teknisi sarpras untuk inspeksi kompresor dan penggantian unit cadangan.",
      evidenceCount: 4,
      confidenceScore: 0.98,
    },
  ],
}: AiInsightBannerProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-400">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <h3 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            Rekomendasi & Wawasan Intelijen AI
          </h3>
          <Badge variant="indigo" className="text-[10px]">
            Real-Time Analysis
          </Badge>
        </div>
        <span className="text-xs text-slate-400 hidden sm:inline">
          Dihasilkan berbasis model analitik & xAI Grok
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {insights.map((insight) => (
          <Card
            key={insight.id}
            className="border-l-4 border-l-indigo-600 bg-linear-to-r from-indigo-50/30 to-white dark:from-indigo-950/20 dark:to-slate-900 shadow-2xs"
          >
            <CardContent className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Badge
                    variant={
                      insight.severity === "ACTION_REQUIRED"
                        ? "danger"
                        : insight.severity === "WARNING"
                        ? "warning"
                        : "secondary"
                    }
                    className="text-[10px] font-semibold"
                  >
                    {insight.severity === "ACTION_REQUIRED"
                      ? "Tindakan Diperlukan"
                      : insight.severity === "WARNING"
                      ? "Peringatan Pola"
                      : "Informasi"}
                  </Badge>
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    {insight.category === "ACADEMIC" ? "Akademik" : "Fasilitas"}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-slate-400">
                  <ShieldCheck className="h-3 w-3 text-emerald-500" />
                  <span>{(insight.confidenceScore * 100).toFixed(0)}% Akurasi</span>
                </div>
              </div>

              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">
                {insight.title}
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {insight.description}
              </p>

              {/* Action Recommendation */}
              <div className="rounded-lg bg-white dark:bg-slate-800/80 p-2.5 border border-slate-200/80 dark:border-slate-700/60 flex items-start gap-2 text-xs">
                {insight.severity === "ACTION_REQUIRED" ? (
                  <AlertCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                ) : (
                  <Info className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Saran Tindakan:{" "}
                  </span>
                  <span className="text-slate-600 dark:text-slate-300">
                    {insight.suggestedAction}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
