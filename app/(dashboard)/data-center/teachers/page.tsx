"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Search, Download, ChevronUp, ChevronDown, ChevronLeft, ChevronRight,
  GraduationCap, BookOpen, Briefcase, Filter, Eye, CheckCircle2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TeacherItem, INITIAL_CLASSES } from "@/lib/data/mock-school-data";
import { ProfileInspectModal } from "@/components/data-center/profile-inspect-modal";

type SortField = "fullName" | "nip" | "specialization";
type SortDir = "asc" | "desc";

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("fullName");
  const [sortOrder, setSortOrder] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [inspectTeacher, setInspectTeacher] = useState<TeacherItem | null>(null);
  const perPage = 10;

  const fetchTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), perPage: String(perPage), sortBy, sortOrder });
      if (search) params.set("search", search);
      const res = await fetch(`/api/v1/teachers?${params}`);
      const json = await res.json();
      if (json.success) {
        setTeachers(json.data);
        setMeta({ total: json.meta.total, totalPages: json.meta.totalPages });
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, sortBy, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(fetchTeachers, 300);
    return () => clearTimeout(timer);
  }, [fetchTeachers]);

  const handleSort = (field: SortField) => {
    if (sortBy === field) setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    else { setSortBy(field); setSortOrder("asc"); }
    setPage(1);
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortBy !== field) return <ChevronUp className="h-3 w-3 opacity-30" />;
    return sortOrder === "asc" ? <ChevronUp className="h-3 w-3 text-indigo-600" /> : <ChevronDown className="h-3 w-3 text-indigo-600" />;
  };

  const exportCSV = () => {
    const headers = ["NIP", "Nama Lengkap", "Mata Pelajaran", "Status Kepegawaian", "Kelas Diampu"];
    const rows = teachers.map((t) => [t.nip, t.fullName, t.specialization, t.employmentStatus, t.assignedClasses.join("; ")]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `schoolmind-teachers-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-800">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Direktori Dewan Guru & Pendidik
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">{meta.total} tenaga pendidik terdaftar</p>
        </div>
        <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5">
          <Download className="h-3.5 w-3.5" />
          Ekspor CSV
        </Button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[
          { label: "Total Guru", value: meta.total, icon: GraduationCap, color: "text-indigo-600 bg-indigo-50" },
          { label: "PNS / Tetap", value: "2", icon: Briefcase, color: "text-emerald-600 bg-emerald-50" },
          { label: "Mapel Diajarkan", value: "8", icon: BookOpen, color: "text-blue-600 bg-blue-50" },
        ].map((stat) => (
          <Card key={stat.label} className="border border-zinc-200/70 shadow-xs">
            <CardContent className="p-3.5 flex items-center gap-3">
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${stat.color}`}>
                <stat.icon className="h-4 w-4" />
              </div>
              <div>
                <div className="text-base font-semibold text-zinc-900 dark:text-white">{stat.value}</div>
                <div className="text-[11px] text-zinc-500">{stat.label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
          <Input
            type="text"
            placeholder="Cari nama, NIP, atau mata pelajaran..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9 h-8.5 text-xs"
          />
        </div>
      </div>

      {/* Table */}
      <Card className="shadow-xs border border-zinc-200/70 dark:border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold text-zinc-600">No</th>
                <th className="px-4 py-2.5 text-left font-semibold text-zinc-600 cursor-pointer hover:text-indigo-600" onClick={() => handleSort("nip")}>
                  <span className="flex items-center gap-1">NIP <SortIcon field="nip" /></span>
                </th>
                <th className="px-4 py-2.5 text-left font-semibold text-zinc-600 cursor-pointer hover:text-indigo-600" onClick={() => handleSort("fullName")}>
                  <span className="flex items-center gap-1">Nama Guru <SortIcon field="fullName" /></span>
                </th>
                <th className="px-4 py-2.5 text-left font-semibold text-zinc-600 cursor-pointer hover:text-indigo-600" onClick={() => handleSort("specialization")}>
                  <span className="flex items-center gap-1">Mata Pelajaran <SortIcon field="specialization" /></span>
                </th>
                <th className="px-4 py-2.5 text-left font-semibold text-zinc-600">Status</th>
                <th className="px-4 py-2.5 text-left font-semibold text-zinc-600">Wali Kelas</th>
                <th className="px-4 py-2.5 text-left font-semibold text-zinc-600">Kelas Diajar</th>
                <th className="px-4 py-2.5 text-left font-semibold text-zinc-600">Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {[...Array(7)].map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-3 rounded bg-zinc-100 dark:bg-zinc-800 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : teachers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center">
                    <GraduationCap className="h-8 w-8 mx-auto mb-2 opacity-30 text-zinc-400" />
                    <span className="text-xs text-zinc-400">Tidak ada data guru ditemukan.</span>
                  </td>
                </tr>
              ) : (
                teachers.map((teacher, idx) => {
                  const firstName = teacher.fullName.split(",")[0].toLowerCase();
                  const walasClasses = INITIAL_CLASSES.filter((c) =>
                    c.homeroomTeacher.toLowerCase().includes(firstName)
                  ).map((c) => c.name);
                  return (
                  <tr key={teacher.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40 transition-colors">
                    <td className="px-4 py-2.5 text-zinc-400">{(page - 1) * perPage + idx + 1}</td>
                    <td className="px-4 py-2.5 font-mono text-zinc-500">{teacher.nip || "—"}</td>
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => setInspectTeacher(teacher)}
                        className="text-left group cursor-pointer"
                        title="Klik untuk preview profil guru"
                      >
                        <div className="font-medium text-zinc-900 dark:text-zinc-100 group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition-colors">
                          {teacher.fullName}
                        </div>
                        <div className="text-zinc-400">{teacher.email || "—"}</div>
                      </button>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant="indigo">{teacher.specialization}</Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      {(teacher.employmentStatus || "").includes("PNS") ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" /> PNS
                        </span>
                      ) : (
                        <Badge variant="secondary">{(teacher.employmentStatus || "Tetap").split(" ")[0]}</Badge>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      {walasClasses.length > 0 ? (
                        <Badge variant="success" className="text-[10px]">
                          Walas {walasClasses[0]}
                        </Badge>
                      ) : (
                        <span className="text-zinc-400 text-[11px]">Bukan Walas</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {(teacher.assignedClasses || []).slice(0, 2).map((cls) => (
                          <Badge key={cls} variant="secondary" className="text-[10px]">{cls}</Badge>
                        ))}
                        {(teacher.assignedClasses || []).length > 2 && (
                          <Badge variant="outline" className="text-[10px]">+{teacher.assignedClasses.length - 2}</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-indigo-600"
                        title="Preview Profil Guru"
                        onClick={() => setInspectTeacher(teacher)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-zinc-100 dark:border-zinc-800 px-4 py-2.5">
          <span className="text-xs text-zinc-500">Menampilkan {teachers.length} dari {meta.total} guru</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="text-xs text-zinc-700 dark:text-zinc-300 px-2">{page} / {meta.totalPages}</span>
            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))} disabled={page === meta.totalPages}>
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      <ProfileInspectModal
        target={inspectTeacher ? { kind: "teacher", data: inspectTeacher } : null}
        onClose={() => setInspectTeacher(null)}
      />
    </div>
  );
}
