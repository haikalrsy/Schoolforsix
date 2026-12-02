"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Search, Download, ChevronUp, ChevronDown, ChevronLeft, ChevronRight,
  Users, Award, BookOpen, TrendingUp, GraduationCap, Filter,
  PlusCircle, Pencil, Trash2, X, Check, Eye,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StudentItem, INITIAL_CLASSES } from "@/lib/data/mock-school-data";
import { ProfileInspectModal } from "@/components/data-center/profile-inspect-modal";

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
  const [gradeFilter, setGradeFilter] = useState("");
  const [majorFilter, setMajorFilter] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("fullName");
  const [sortOrder, setSortOrder] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const perPage = 10;

  // RBAC permissions & CRUD modal state
  const [canWrite, setCanWrite] = useState(false);
  const [canDelete, setCanDelete] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [inspectStudent, setInspectStudent] = useState<(StudentItem & { avgScore?: number }) | null>(null);

  // Form fields
  const [formNisn, setFormNisn] = useState("");
  const [formNis, setFormNis] = useState("");
  const [formName, setFormName] = useState("");
  const [formGender, setFormGender] = useState<"M" | "F">("M");
  const [formClass, setFormClass] = useState("X-BR-1");
  const [formGrade, setFormGrade] = useState(10);
  const [formMajor, setFormMajor] = useState<"BR" | "MP" | "AK" | "DKV" | "RPL">("BR");
  const [formStatus, setFormStatus] = useState<"Aktif" | "Cuti" | "Lulus">("Aktif");
  const [formGpa, setFormGpa] = useState("82.0");

  useEffect(() => {
    fetch("/api/v1/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const role = json?.data?.user?.role;
        if (["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "ADMIN_STAFF"].includes(role)) {
          setCanWrite(true);
        }
        if (["SUPER_ADMIN", "ADMIN_STAFF"].includes(role)) {
          setCanDelete(true);
        }
      })
      .catch(() => {});
  }, []);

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
    const timer = setTimeout(fetchStudents, 250);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortBy !== field) return <ChevronUp className="h-3 w-3 opacity-30" />;
    return sortOrder === "asc" ? <ChevronUp className="h-3 w-3 text-indigo-600" /> : <ChevronDown className="h-3 w-3 text-indigo-600" />;
  };

  const openCreateModal = () => {
    setModalMode("create");
    setEditingId(null);
    setFormNisn(`008${Math.floor(1000000 + Math.random() * 8999999)}`);
    setFormNis(`2425${Math.floor(1000 + Math.random() * 8999)}`);
    setFormName("");
    setFormGender("M");
    setFormClass("X-BR-1");
    setFormGrade(10);
    setFormMajor("BR");
    setFormStatus("Aktif");
    setFormGpa("82.0");
  };

  const openEditModal = (s: StudentItem) => {
    setModalMode("edit");
    setEditingId(s.id);
    setFormNisn(s.nisn);
    setFormNis(s.nis);
    setFormName(s.fullName);
    setFormGender(s.gender);
    setFormClass(s.className);
    setFormGrade(s.gradeLevel);
    setFormMajor((s.major as "BR" | "MP" | "AK" | "DKV" | "RPL") || "RPL");
    setFormStatus((s.academicStatus as "Aktif" | "Cuti" | "Lulus") || "Aktif");
    setFormGpa(String(s.gpa));
  };

  const handleClassChange = (clsName: string) => {
    setFormClass(clsName);
    const matched = INITIAL_CLASSES.find((c) => c.name === clsName);
    if (matched) {
      setFormGrade(matched.gradeLevel);
      setFormMajor(matched.major as "BR" | "MP" | "AK" | "DKV" | "RPL");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const isCreate = modalMode === "create";
      const res = await fetch("/api/v1/students", {
        method: isCreate ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isCreate
            ? {
                nisn: formNisn,
                nis: formNis,
                fullName: formName,
                gender: formGender,
                className: formClass,
                gradeLevel: formGrade,
                major: formMajor,
                academicStatus: formStatus,
                gpa: Number(formGpa),
              }
            : {
                id: editingId,
                fullName: formName,
                className: formClass,
                gradeLevel: formGrade,
                major: formMajor,
                academicStatus: formStatus,
                gpa: Number(formGpa),
              }
        ),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: "err", text: json.error || "Gagal menyimpan data siswa." });
      } else {
        setFeedback({ type: "ok", text: json.message });
        setModalMode(null);
        fetchStudents();
      }
    } catch {
      setFeedback({ type: "err", text: "Terjadi kesalahan koneksi." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (s: StudentItem) => {
    if (!confirm(`Hapus data siswa "${s.fullName}"?`)) return;
    try {
      const res = await fetch(`/api/v1/students?id=${encodeURIComponent(s.id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: "err", text: json.error || "Gagal menghapus data siswa." });
      } else {
        setFeedback({ type: "ok", text: json.message });
        fetchStudents();
      }
    } catch {
      setFeedback({ type: "err", text: "Koneksi gagal saat menghapus siswa." });
    }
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-800">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Manajemen Data Peserta Didik
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            {meta.total} siswa terdaftar · Data tersinkronisasi dari sistem akademik
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5">
            <Download className="h-3.5 w-3.5" />
            Ekspor CSV
          </Button>
          {canWrite && (
            <Button size="sm" onClick={openCreateModal} className="gap-1.5">
              <PlusCircle className="h-3.5 w-3.5" />
              Tambah Siswa
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-xs flex items-center justify-between ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
              : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300"
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="p-0.5 cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Create / Edit Student Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-800 dark:bg-[#111113] space-y-4 animate-scale-in">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                {modalMode === "create" ? "Tambah Peserta Didik Baru" : "Ubah Data Siswa"}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              {modalMode === "create" && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">NISN</label>
                    <Input value={formNisn} onChange={(e) => setFormNisn(e.target.value)} required />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">NIS</label>
                    <Input value={formNis} onChange={(e) => setFormNis(e.target.value)} required />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Nama Lengkap</label>
                <Input
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Contoh: Nadia Putri Lestari"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Kelas</label>
                  <select
                    value={formClass}
                    onChange={(e) => handleClassChange(e.target.value)}
                    className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    {INITIAL_CLASSES.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as "Aktif" | "Cuti" | "Lulus")}
                    className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Cuti">Cuti</option>
                    <option value="Lulus">Lulus</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {modalMode === "create" && (
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Jenis Kelamin</label>
                    <select
                      value={formGender}
                      onChange={(e) => setFormGender(e.target.value as "M" | "F")}
                      className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <option value="M">Laki-laki</option>
                      <option value="F">Perempuan</option>
                    </select>
                  </div>
                )}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Rerata Nilai Awal (0-100)</label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={formGpa}
                    onChange={(e) => setFormGpa(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setModalMode(null)}>
                  Batal
                </Button>
                <Button type="submit" size="sm" isLoading={submitting} className="gap-1.5">
                  <Check className="h-3.5 w-3.5" />
                  {modalMode === "create" ? "Simpan Siswa" : "Perbarui"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Siswa", value: meta.total, icon: Users, color: "text-blue-600 bg-blue-50 dark:bg-blue-950/50" },
          { label: "GPA Tertinggi", value: "96.0", icon: Award, color: "text-amber-600 bg-amber-50 dark:bg-amber-950/50" },
          { label: "Rerata Sekolah", value: "82.8", icon: TrendingUp, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50" },
          { label: "Tingkat Lulus KKM", value: "94.2%", icon: BookOpen, color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50" },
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

      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
          <Input
            type="text"
            placeholder="Cari nama siswa, NISN, atau kelas..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9 h-8.5 text-xs"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Filter className="h-3.5 w-3.5 text-zinc-400" />
          <select
            value={gradeFilter}
            onChange={(e) => { setGradeFilter(e.target.value); setPage(1); }}
            className="h-8.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">Semua Kelas</option>
            <option value="10">Kelas X</option>
            <option value="11">Kelas XI</option>
            <option value="12">Kelas XII</option>
          </select>
          <select
            value={majorFilter}
            onChange={(e) => { setMajorFilter(e.target.value); setPage(1); }}
            className="h-8.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">Semua Jurusan</option>
            <option value="BR">BR (Bisnis Retail)</option>
            <option value="MP">MP (Manajemen Perkantoran)</option>
            <option value="AK">AK (Akuntansi)</option>
            <option value="DKV">DKV (Desain Komunikasi Visual)</option>
            <option value="RPL">RPL (Rekayasa Perangkat Lunak)</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <Card className="shadow-xs border border-zinc-200/70 dark:border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60">
              <tr>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">No</th>
                <th
                  className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide cursor-pointer hover:text-indigo-600"
                  onClick={() => handleSort("nisn")}
                >
                  <span className="flex items-center gap-1">NISN <SortIcon field="nisn" /></span>
                </th>
                <th
                  className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide cursor-pointer hover:text-indigo-600"
                  onClick={() => handleSort("fullName")}
                >
                  <span className="flex items-center gap-1">Nama Siswa <SortIcon field="fullName" /></span>
                </th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Kelas / Jurusan</th>
                <th
                  className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide cursor-pointer hover:text-indigo-600"
                  onClick={() => handleSort("gpa")}
                >
                  <span className="flex items-center gap-1">Rerata Nilai <SortIcon field="gpa" /></span>
                </th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Kehadiran</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Status</th>
                {canWrite && (
                  <th className="px-4 py-2.5 text-right text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {[...Array(canWrite ? 8 : 7)].map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-3 rounded bg-zinc-100 dark:bg-zinc-800 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={canWrite ? 8 : 7} className="px-4 py-10 text-center text-zinc-400">
                    <GraduationCap className="h-8 w-8 mx-auto mb-2 opacity-30" />
                    <span className="block text-xs">Tidak ada data siswa yang cocok dengan kriteria pencarian.</span>
                  </td>
                </tr>
              ) : (
                students.map((student, idx) => (
                  <tr key={student.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40 transition-colors">
                    <td className="px-4 py-2.5 text-zinc-400">{(page - 1) * perPage + idx + 1}</td>
                    <td className="px-4 py-2.5 text-zinc-600 dark:text-zinc-400 font-mono">{student.nisn}</td>
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => setInspectStudent(student)}
                        className="text-left group cursor-pointer"
                        title="Klik untuk preview profil & gambar karakter"
                      >
                        <div className="font-medium text-zinc-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {student.fullName}
                        </div>
                        <div className="text-zinc-400">{student.gender === "M" ? "Laki-laki" : "Perempuan"} · NIS: {student.nis}</div>
                      </button>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant="secondary" className="font-medium">{student.className}</Badge>
                      <div className="text-zinc-400 mt-0.5">{student.major}</div>
                    </td>
                    <td className="px-4 py-2.5">
                      <GradeColorBadge score={student.avgScore || student.gpa} />
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <div className="h-1.5 w-16 rounded-full bg-zinc-200 dark:bg-zinc-700 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${student.attendancePct >= 90 ? "bg-emerald-500" : "bg-amber-500"}`}
                            style={{ width: `${student.attendancePct}%` }}
                          />
                        </div>
                        <span className="text-zinc-600 dark:text-zinc-400">{student.attendancePct}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={student.academicStatus} />
                    </td>
                    {canWrite && (
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-indigo-600"
                            title="Preview Profil Siswa"
                            onClick={() => setInspectStudent(student)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            title="Ubah Data Siswa"
                            onClick={() => openEditModal(student)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-rose-500 hover:text-rose-600"
                              title="Hapus Siswa"
                              onClick={() => handleDelete(student)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-zinc-100 dark:border-zinc-800 px-4 py-2.5">
          <span className="text-xs text-zinc-500">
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
            <span className="text-xs text-zinc-700 dark:text-zinc-300 px-2">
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

      <ProfileInspectModal
        target={inspectStudent ? { kind: "student", data: inspectStudent } : null}
        onClose={() => setInspectStudent(null)}
      />
    </div>
  );
}
