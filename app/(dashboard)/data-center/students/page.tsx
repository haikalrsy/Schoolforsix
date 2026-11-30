"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Search, Download, ChevronUp, ChevronDown, ChevronLeft, ChevronRight,
  Users, Award, BookOpen, TrendingUp, GraduationCap, Filter, Eye,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StudentItem } from "@/lib/data/mock-school-data";

type SortField = "fullName" | "nisn" | "gradeLevel" | "gpa";
type SortDir = "asc" | "desc";

function GradeColorBadge({ score }: { score: number }) {
  if (score >= 90) return <Badge variant="success">{score.toFixed(1)} — A</Badge>;
  if (score >= 80) return <Badge variant="indigo">{score.toFixed(1)} — B+</Badge>;
  if (score >= 75) return <Badge variant="secondary">{score.toFixed(1)} — B</Badge>;
  return <Badge variant="danger">{score.toFixed(1)} — Di bawah KKM</Badge>;
}

function StatusBadge({ status }: { status: string }) {
  if (status === "Aktif") return <Badge variant="success">Aktif</Badge>;
  return <Badge variant="secondary">{status}</Badge>;
}

export default function StudentsPage() {
  const [students, setStudents] = useState<(StudentItem & { avgScore?: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState<string>("");
  const [majorFilter, setMajorFilter] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortField>("fullName");
  const [sortOrder, setSortOrder] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const perPage = 10;

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        perPage: String(perPage),
        sortBy,
        sortOrder,
      });
      if (search) params.set("search", search);
      if (gradeFilter) params.set("gradeLevel", gradeFilter);
      if (majorFilter) params.set("major", majorFilter);

      const res = await fetch(`/api/v1/students?${params}`);
      const json = await res.json();
      if (json.success) {
        setStudents(json.data);
        setMeta({ total: json.meta.total, totalPages: json.meta.totalPages });
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, gradeFilter, majorFilter, sortBy, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(fetchStudents, 300);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
    setPage(1);
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortBy !== field) return <ChevronUp className="h-3 w-3 opacity-30" />;
    return sortOrder === "asc" ? <ChevronUp className="h-3 w-3 text-indigo-600" /> : <ChevronDown className="h-3 w-3 text-indigo-600" />;
  };

  const exportCSV = () => {
    const headers = ["NISN", "NIS", "Nama Lengkap", "Gender", "Kelas", "Jurusan", "Rerata Nilai", "Status"];
    const rows = students.map((s) => [s.nisn, s.nis, s.fullName, s.gender === "M" ? "Laki-laki" : "Perempuan", s.className, s.major, (s.avgScore || s.gpa).toFixed(1), s.academicStatus]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `schoolmind-students-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-600" />
            Manajemen Data Peserta Didik
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {meta.total} siswa terdaftar · Data tersinkronisasi dari sistem akademik
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5">
            <Download className="h-3.5 w-3.5" />
            Ekspor CSV
          </Button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Siswa", value: meta.total, icon: Users, color: "text-blue-600 bg-blue-50" },
          { label: "GPA Tertinggi", value: "96.0", icon: Award, color: "text-amber-600 bg-amber-50" },
          { label: "Rerata Sekolah", value: "82.8", icon: TrendingUp, color: "text-emerald-600 bg-emerald-50" },
          { label: "Tingkat Lulus KKM", value: "94.2%", icon: BookOpen, color: "text-indigo-600 bg-indigo-50" },
        ].map((stat) => (
          <Card key={stat.label} className="border border-slate-200/70 shadow-xs">
            <CardContent className="p-3.5 flex items-center gap-3">
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${stat.color}`}>
                <stat.icon className="h-4 w-4" />
              </div>
              <div>
                <div className="text-base font-bold text-slate-900 dark:text-white">{stat.value}</div>
                <div className="text-[11px] text-slate-500">{stat.label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <Input
            type="text"
            placeholder="Cari nama, NISN, NIS, atau kelas..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9 h-8.5 text-xs"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Filter className="h-3.5 w-3.5 text-slate-400" />
          <select
            value={gradeFilter}
            onChange={(e) => { setGradeFilter(e.target.value); setPage(1); }}
            className="h-8.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">Semua Kelas</option>
            <option value="10">Kelas X</option>
            <option value="11">Kelas XI</option>
            <option value="12">Kelas XII</option>
          </select>
          <select
            value={majorFilter}
            onChange={(e) => { setMajorFilter(e.target.value); setPage(1); }}
            className="h-8.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">Semua Jurusan</option>
            <option value="MIPA">MIPA</option>
            <option value="IPS">IPS</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <Card className="shadow-xs border border-slate-200/70 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600 dark:text-slate-400">No</th>
                <th
                  className="px-4 py-2.5 text-left font-semibold text-slate-600 cursor-pointer hover:text-indigo-600"
                  onClick={() => handleSort("nisn")}
                >
                  <span className="flex items-center gap-1">NISN <SortIcon field="nisn" /></span>
                </th>
                <th
                  className="px-4 py-2.5 text-left font-semibold text-slate-600 cursor-pointer hover:text-indigo-600"
                  onClick={() => handleSort("fullName")}
                >
                  <span className="flex items-center gap-1">Nama Siswa <SortIcon field="fullName" /></span>
                </th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Kelas / Jurusan</th>
                <th
                  className="px-4 py-2.5 text-left font-semibold text-slate-600 cursor-pointer hover:text-indigo-600"
                  onClick={() => handleSort("gpa")}
                >
                  <span className="flex items-center gap-1">Rerata Nilai <SortIcon field="gpa" /></span>
                </th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Kehadiran</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Status</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {[...Array(8)].map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-3 rounded bg-slate-100 dark:bg-slate-800 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                    <GraduationCap className="h-8 w-8 mx-auto mb-2 opacity-30" />
                    <span className="block text-xs">Tidak ada data siswa yang cocok dengan kriteria pencarian.</span>
                  </td>
                </tr>
              ) : (
                students.map((student, idx) => (
                  <tr key={student.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40 transition-colors">
                    <td className="px-4 py-2.5 text-slate-400">{(page - 1) * perPage + idx + 1}</td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400 font-mono">{student.nisn}</td>
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{student.fullName}</div>
                      <div className="text-slate-400">{student.gender === "M" ? "Laki-laki" : "Perempuan"} · NIS: {student.nis}</div>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant="secondary" className="font-medium">{student.className}</Badge>
                      <div className="text-slate-400 mt-0.5">{student.major}</div>
                    </td>
                    <td className="px-4 py-2.5">
                      <GradeColorBadge score={student.avgScore || student.gpa} />
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <div className="h-1.5 w-16 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${student.attendancePct >= 90 ? "bg-emerald-500" : "bg-amber-500"}`}
                            style={{ width: `${student.attendancePct}%` }}
                          />
                        </div>
                        <span className="text-slate-600 dark:text-slate-400">{student.attendancePct}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={student.academicStatus} />
                    </td>
                    <td className="px-4 py-2.5">
                      <Button variant="ghost" size="icon" className="h-7 w-7" title="Lihat Detail Siswa">
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 px-4 py-2.5">
          <span className="text-xs text-slate-500">
            Menampilkan {students.length} dari {meta.total} data siswa
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-7 w-7"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="text-xs text-slate-700 dark:text-slate-300 px-2">
              {page} / {meta.totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-7 w-7"
              onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
              disabled={page === meta.totalPages}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
