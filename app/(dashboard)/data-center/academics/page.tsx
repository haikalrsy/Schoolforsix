"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Search, Download, ChevronLeft, ChevronRight, BookOpen,
  TrendingUp, Award, BarChart2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AcademicRecordItem } from "@/lib/data/mock-school-data";

type AcademicRecordEnriched = AcademicRecordItem & { dummy?: boolean };

function ScoreBadge({ score }: { score: number }) {
  if (score >= 90) return <Badge variant="success">{score} — A</Badge>;
  if (score >= 83) return <Badge variant="indigo">{score} — B+</Badge>;
  if (score >= 75) return <Badge variant="secondary">{score} — B</Badge>;
  return <Badge variant="danger">{score} — Di bawah KKM</Badge>;
}

export default function AcademicsPage() {
  const [records, setRecords] = useState<AcademicRecordEnriched[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [assessmentFilter, setAssessmentFilter] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({
    total: 0,
    totalPages: 1,
    aggregates: { avg: 0, highest: 0, lowest: 0, passingCount: 0, passingRate: 0 },
  });
  const perPage = 10;

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), perPage: String(perPage) });
      if (search) params.set("search", search);
      if (assessmentFilter) params.set("assessmentType", assessmentFilter);
      const res = await fetch(`/api/v1/academics?${params}`);
      const json = await res.json();
      if (json.success) {
        setRecords(json.data);
        setMeta({
          total: json.meta.total,
          totalPages: json.meta.totalPages,
          aggregates: json.meta.aggregates || { avg: 0, highest: 0, lowest: 0, passingCount: 0, passingRate: 0 },
        });
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, assessmentFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchRecords, 300);
    return () => clearTimeout(timer);
  }, [fetchRecords]);

  const exportCSV = () => {
    const headers = ["Nama Siswa", "Kelas", "Mata Pelajaran", "Jenis Penilaian", "Nilai", "Grade", "Semester", "Tahun Ajaran", "Tanggal"];
    const rows = records.map((r) => [r.studentName, r.className, r.subjectName, r.assessmentType, r.score, r.letterGrade, r.semester, r.academicYear, r.assessedAt]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `schoolmind-academics-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const { aggregates } = meta;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-indigo-600" />
            Rekap Penilaian Akademik Siswa
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {meta.total} data penilaian tercatat · TA 2024/2025 Semester Ganjil
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5">
          <Download className="h-3.5 w-3.5" /> Ekspor CSV
        </Button>
      </div>

      {/* Aggregate Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Rerata Nilai", value: aggregates.avg || "82.8", icon: BarChart2, color: "text-indigo-600 bg-indigo-50" },
          { label: "Nilai Tertinggi", value: aggregates.highest || "96", icon: Award, color: "text-amber-600 bg-amber-50" },
          { label: "Tingkat Lulus KKM", value: `${aggregates.passingRate || 85.7}%`, icon: TrendingUp, color: "text-emerald-600 bg-emerald-50" },
          { label: "Total Penilaian", value: meta.total, icon: BookOpen, color: "text-blue-600 bg-blue-50" },
        ].map((s) => (
          <Card key={s.label} className="border border-slate-200/70 shadow-xs">
            <CardContent className="p-3.5 flex items-center gap-3">
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${s.color}`}>
                <s.icon className="h-4 w-4" />
              </div>
              <div>
                <div className="text-base font-bold text-slate-900 dark:text-white">{s.value}</div>
                <div className="text-[11px] text-slate-500">{s.label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <Input
            type="text"
            placeholder="Cari nama siswa, kelas, atau mata pelajaran..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9 h-8.5 text-xs"
          />
        </div>
        <select
          value={assessmentFilter}
          onChange={(e) => { setAssessmentFilter(e.target.value); setPage(1); }}
          className="h-8.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
        >
          <option value="">Semua Penilaian</option>
          <option value="UH1">Ulangan Harian 1</option>
          <option value="UH2">Ulangan Harian 2</option>
          <option value="PTS">Penilaian Tengah Semester</option>
          <option value="PAS">Penilaian Akhir Semester</option>
        </select>
      </div>

      {/* Table */}
      <Card className="shadow-xs border border-slate-200/70 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Nama Siswa</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Kelas</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Mata Pelajaran</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Jenis Penilaian</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Nilai</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Semester</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Tanggal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {[...Array(7)].map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-3 rounded bg-slate-100 dark:bg-slate-800 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center">
                    <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-30 text-slate-400" />
                    <span className="text-xs text-slate-400">Tidak ada data nilai ditemukan.</span>
                  </td>
                </tr>
              ) : (
                records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40 transition-colors">
                    <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">{rec.studentName}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant="secondary">{rec.className}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">{rec.subjectName}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant="outline">{rec.assessmentType}</Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <ScoreBadge score={rec.score} />
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">{rec.semester} · {rec.academicYear}</td>
                    <td className="px-4 py-2.5 text-slate-400">{rec.assessedAt}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 px-4 py-2.5">
          <span className="text-xs text-slate-500">Menampilkan {records.length} dari {meta.total} penilaian</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="text-xs text-slate-700 px-2">{page} / {meta.totalPages}</span>
            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))} disabled={page === meta.totalPages}>
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
