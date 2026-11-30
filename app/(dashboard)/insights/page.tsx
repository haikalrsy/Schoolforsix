"use client";

import React, { useState } from "react";
import {
  Lightbulb, Sparkles, CheckCircle2, AlertCircle, ShieldCheck, RefreshCw, Filter,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface InsightRecord {
  id: string;
  category: "ACADEMIC" | "FACILITY" | "ACHIEVEMENT";
  severity: "INFO" | "WARNING" | "ACTION_REQUIRED";
  title: string;
  description: string;
  supportingData: string;
  suggestedAction: string;
  confidence: number;
  period: string;
  reviewStatus: "NEW" | "REVIEWED" | "ACTIONED";
}

const INITIAL_INSIGHTS: InsightRecord[] = [
  {
    id: "ins-1",
    category: "ACADEMIC",
    severity: "WARNING",
    title: "Varians Nilai Tinggi pada Matematika Peminatan Kelas XI-MIPA-2",
    description:
      "Standar deviasi nilai ulangan harian meningkat menjadi 14.2 poin dibanding rerata sekolah 8.1 poin. Korelasi teramati pada topik Kalkulus Dasar, namun bukan merupakan bukti kausal tunggal.",
    supportingData: "32 siswa dianalisis · Rerata 76.5 · 12% di bawah KKM 75.0",
    suggestedAction: "Jadwalkan klinik pendampingan belajar kelompok kecil bersama guru pengampu.",
    confidence: 0.94,
    period: "Nov 2024",
    reviewStatus: "NEW",
  },
  {
    id: "ins-2",
    category: "FACILITY",
    severity: "ACTION_REQUIRED",
    title: "Lonjakan Laporan Kerusakan Pending di Lab Komputer B & Sanitasi Gedung B",
    description:
      "Terdapat 2 laporan berstatus HIGH/CRITICAL yang belum terselesaikan melewati ambang batas SLA 24 jam.",
    supportingData: "Z-Score insiden: +2.14 σ · 3 laporan aktif",
    suggestedAction: "Prioritaskan penugasan teknisi sarpras sebelum jadwal asesmen berbasis komputer.",
    confidence: 0.98,
    period: "Nov 2024",
    reviewStatus: "NEW",
  },
  {
    id: "ins-3",
    category: "ACHIEVEMENT",
    severity: "INFO",
    title: "Tren Positif Prestasi Sains & Akademik Tingkat Provinsi-Nasional",
    description:
      "Perolehan medali bidang Sains dan Kimia meningkat 50% dibanding periode semester genap tahun ajaran sebelumnya.",
    supportingData: "4 prestasi tercatat · 50% tingkat Provinsi & Nasional",
    suggestedAction: "Dokumentasikan praktik baik pembinaan OSN untuk direplikasi ke mata pelajaran IPS.",
    confidence: 0.91,
    period: "Semester Ganjil 24/25",
    reviewStatus: "REVIEWED",
  },
];

export default function InsightsPage() {
  const [insights, setInsights] = useState<InsightRecord[]>(INITIAL_INSIGHTS);
  const [catFilter, setCatFilter] = useState<string>("ALL");

  const updateStatus = (id: string, status: InsightRecord["reviewStatus"]) => {
    setInsights((prev) =>
      prev.map((item) => (item.id === id ? { ...item, reviewStatus: status } : item))
    );
  };

  const filtered = insights.filter((i) => catFilter === "ALL" || i.category === catFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-amber-500" />
            Pusat Wawasan & Rekomendasi AI
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Deteksi pola berkala berbasis bukti statistik terverifikasi dengan alur peninjauan manusia.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-slate-400" />
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="h-8.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <option value="ALL">Semua Kategori</option>
            <option value="ACADEMIC">Akademik</option>
            <option value="FACILITY">Sarana & Prasarana</option>
            <option value="ACHIEVEMENT">Prestasi Siswa</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filtered.map((item) => (
          <Card key={item.id} className="border-l-4 border-l-indigo-600">
            <CardContent className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      item.severity === "ACTION_REQUIRED"
                        ? "danger"
                        : item.severity === "WARNING"
                        ? "warning"
                        : "indigo"
                    }
                  >
                    {item.severity}
                  </Badge>
                  <Badge variant="secondary">{item.category}</Badge>
                  <span className="text-[11px] text-slate-400">{item.period}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                    Bukti: {(item.confidence * 100).toFixed(0)}%
                  </span>
                  <Badge
                    variant={
                      item.reviewStatus === "ACTIONED"
                        ? "success"
                        : item.reviewStatus === "REVIEWED"
                        ? "indigo"
                        : "outline"
                    }
                  >
                    {item.reviewStatus}
                  </Badge>
                </div>
              </div>

              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.description}</p>

              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-[11px] text-slate-500 flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                <span><strong>Data Pendukung:</strong> {item.supportingData}</span>
              </div>

              <div className="rounded-lg bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-indigo-900 dark:text-indigo-200">Rekomendasi Tindakan: </strong>
                    <span className="text-indigo-800 dark:text-indigo-300">{item.suggestedAction}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {item.reviewStatus === "NEW" && (
                    <Button size="sm" variant="outline" onClick={() => updateStatus(item.id, "REVIEWED")}>
                      Tandai Ditinjau
                    </Button>
                  )}
                  {item.reviewStatus !== "ACTIONED" && (
                    <Button size="sm" onClick={() => updateStatus(item.id, "ACTIONED")} className="gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Tindak Lanjuti
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
