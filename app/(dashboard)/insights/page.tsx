"use client";

import React, { useState } from "react";
import {
  Sparkles, CheckCircle2, AlertCircle, ShieldCheck, Filter, Cpu,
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
    title: "Perbedaan Nilai Matematika Kelas XI-RPL-1 Terlalu Jauh",
    description:
      "Sebagian siswa sudah sangat paham, namun sekitar 12% siswa masih mendapat nilai di bawah KKM 75 pada materi Matematika Kejuruan.",
    supportingData: "32 siswa dicek · Rata-rata 76.5 · 12% belum mencapai KKM 75",
    suggestedAction: "Adakan jam tambahan atau bimbingan kelompok kecil bersama guru Matematika.",
    confidence: 0.94,
    period: "Nov 2024",
    reviewStatus: "NEW",
  },
  {
    id: "ins-2",
    category: "FACILITY",
    severity: "ACTION_REQUIRED",
    title: "Laporan AC Lab Komputer B & Toilet Gedung B Belum Ditangani",
    description:
      "Ada 2 laporan mendesak yang belum selesai ditangani lebih dari 24 jam dan bisa mengganggu kegiatan belajar.",
    supportingData: "Prioritas tinggi · 3 laporan aktif menunggu perbaikan",
    suggestedAction: "Minta petugas atau teknisi sekolah segera memperbaiki sebelum ujian berlangsung.",
    confidence: 0.98,
    period: "Nov 2024",
    reviewStatus: "NEW",
  },
  {
    id: "ins-3",
    category: "ACHIEVEMENT",
    severity: "INFO",
    title: "Tren Positif Prestasi LKS & Kompetensi Keahlian SMK",
    description:
      "Perolehan prestasi siswa di bidang RPL, Akuntansi, dan DKV meningkat 50% dibanding semester lalu.",
    supportingData: "4 prestasi tercatat · 50% tingkat Provinsi & Nasional",
    suggestedAction: "Dokumentasikan praktik baik pembinaan LKS RPL/AK untuk direplikasi ke jurusan BR, MP, dan DKV.",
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-800/80">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Saran Pintar &amp; Hal Penting Sekolah
            </h1>
            <Badge variant="indigo" className="gap-1 text-[10px]">
              <Cpu className="h-2.5 w-2.5" />
              Saran Otomatis
            </Badge>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Rangkuman masalah nilai dan fasilitas yang ditemukan sistem untuk dicek oleh guru dan pimpinan sekolah.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-zinc-400" />
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="h-8 rounded-md border border-zinc-200 bg-white px-2.5 text-xs text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 focus:outline-hidden"
          >
            <option value="ALL">Semua Kategori</option>
            <option value="ACADEMIC">Akademik</option>
            <option value="FACILITY">Sarana &amp; Prasarana</option>
            <option value="ACHIEVEMENT">Prestasi Siswa</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filtered.map((item, idx) => (
          <Card
            key={item.id}
            className={`border-l-4 border-l-indigo-600 animate-fade-up stagger-${Math.min(idx + 1, 5)}`}
          >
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
                  <span className="text-[11px] text-zinc-400 dark:text-zinc-500">{item.period}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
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

              <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">{item.title}</h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">{item.description}</p>

              <div className="rounded-md bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/60 dark:border-zinc-800 px-3 py-2 text-[11px] text-zinc-600 dark:text-zinc-400 flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                <span><strong className="text-zinc-800 dark:text-zinc-200">Data Pendukung:</strong> {item.supportingData}</span>
              </div>

              <div className="rounded-md bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/60 p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-indigo-950 dark:text-indigo-200">Rekomendasi Tindakan: </strong>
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
                    <Button size="sm" variant="primary" onClick={() => updateStatus(item.id, "ACTIONED")} className="gap-1">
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
