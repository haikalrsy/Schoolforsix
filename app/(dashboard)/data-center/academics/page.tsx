"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Search, Download, ChevronLeft, ChevronRight, BookOpen, Award, AlertCircle, CheckCircle2,
  PlusCircle, Pencil, Trash2, X, Check,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AcademicRecordItem, INITIAL_CLASSES, INITIAL_SUBJECTS, StudentItem } from "@/lib/data/mock-school-data";

function ScoreBadge({ score }: { score: number }) {
  if (score >= 90) return <Badge variant="success">{score} — A</Badge>;
  if (score >= 83) return <Badge variant="indigo">{score} — B+</Badge>;
  if (score >= 75) return <Badge variant="secondary">{score} — B</Badge>;
  return <Badge variant="danger">{score} — Di bawah KKM</Badge>;
}

export default function AcademicsPage() {
  const [records, setRecords] = useState<AcademicRecordItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [assessmentFilter, setAssessmentFilter] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({
    total: 0,
    totalPages: 1,
    aggregates: { avg: 0, highest: 0, lowest: 0, passingRate: 0 },
  });
  const perPage = 15;

  const [canWrite, setCanWrite] = useState(false);
  const [canDelete, setCanDelete] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingRecord, setEditingRecord] = useState<AcademicRecordItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [formStudentId, setFormStudentId] = useState("");
  const [formSubject, setFormSubject] = useState(INITIAL_SUBJECTS[0]?.name || "Matematika Wajib");
  const [formAssessment, setFormAssessment] = useState<"UH1" | "UH2" | "PTS" | "PAS" | "TKA">("UH1");
  const [formScore, setFormScore] = useState("85");

  useEffect(() => {
    fetch("/api/v1/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const role = json?.data?.user?.role;
        if (["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER"].includes(role)) {
          setCanWrite(true);
        }
        if (["SUPER_ADMIN", "TEACHER"].includes(role)) {
          setCanDelete(true);
        }
      })
      .catch(() => {});
  }, []);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), perPage: String(perPage) });
      if (search) params.set("search", search);
      if (classFilter) params.set("className", classFilter);
      if (assessmentFilter) params.set("assessmentType", assessmentFilter);

      const [recRes, stuRes] = await Promise.all([
        fetch(`/api/v1/academics?${params}`),
        fetch(`/api/v1/students?perPage=500`),
      ]);
      const recJson = await recRes.json();
      if (recJson.success) {
        let rows: AcademicRecordItem[] = recJson.data || [];
        if (gradeFilter && !classFilter) {
          const prefix = gradeFilter === "10" ? "X-" : gradeFilter === "11" ? "XI-" : "XII-";
          rows = rows.filter((r) => r.className.startsWith(prefix));
        }
        setRecords(rows);
        setMeta({
          total: recJson.meta.total,
          totalPages: recJson.meta.totalPages,
          aggregates: recJson.meta.aggregates,
        });
      }
      if (stuRes.ok) {
        const stuJson = await stuRes.json();
        if (stuJson.success) {
          setStudents(stuJson.data || []);
          if (!formStudentId && stuJson.data?.length > 0) {
            setFormStudentId(stuJson.data[0].id);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, gradeFilter, classFilter, assessmentFilter, formStudentId]);

  useEffect(() => {
    const timer = setTimeout(fetchRecords, 250);
    return () => clearTimeout(timer);
  }, [fetchRecords]);

  const openCreateModal = () => {
    setModalMode("create");
    setEditingRecord(null);
    if (students.length > 0 && !formStudentId) setFormStudentId(students[0].id);
    setFormSubject(INITIAL_SUBJECTS[0]?.name || "Matematika Wajib");
    setFormAssessment("UH1");
    setFormScore("85");
  };

  const openEditModal = (rec: AcademicRecordItem) => {
    setModalMode("edit");
    setEditingRecord(rec);
    setFormStudentId(rec.studentId);
    setFormSubject(rec.subjectName);
    setFormAssessment(rec.assessmentType);
    setFormScore(String(rec.score));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const isCreate = modalMode === "create";
      const res = await fetch("/api/v1/academics", {
        method: isCreate ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isCreate
            ? {
                studentId: formStudentId,
                subjectName: formSubject,
                assessmentType: formAssessment,
                score: Number(formScore),
              }
            : {
                id: editingRecord?.id,
                subjectName: formSubject,
                assessmentType: formAssessment,
                score: Number(formScore),
              }
        ),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: "err", text: json.error || "Gagal menyimpan nilai." });
      } else {
        setFeedback({ type: "ok", text: json.message });
        setModalMode(null);
        fetchRecords();
      }
    } catch {
      setFeedback({ type: "err", text: "Terjadi kesalahan jaringan." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (rec: AcademicRecordItem) => {
    if (!confirm(`Hapus nilai ${rec.subjectName} milik ${rec.studentName}?`)) return;
    try {
      const res = await fetch(`/api/v1/academics?id=${encodeURIComponent(rec.id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: "err", text: json.error || "Gagal menghapus nilai." });
      } else {
        setFeedback({ type: "ok", text: json.message });
        fetchRecords();
      }
    } catch {
      setFeedback({ type: "err", text: "Koneksi gagal saat menghapus nilai." });
    }
  };

  const exportCSV = () => {
    const headers = ["Nama Siswa", "Kelas", "Mata Pelajaran", "Penilaian", "Nilai", "Predikat", "Semester", "Tanggal"];
    const rows = records.map((r) => [r.studentName, r.className, r.subjectName, r.assessmentType, r.score, r.letterGrade, r.semester, r.assessedAt]);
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-800">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Rekap Penilaian Akademik Siswa
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            {meta.total} data penilaian tercatat · TA 2024/2025 Semester Ganjil
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5">
            <Download className="h-3.5 w-3.5" /> Ekspor CSV
          </Button>
          {canWrite && (
            <Button size="sm" onClick={openCreateModal} className="gap-1.5">
              <PlusCircle className="h-3.5 w-3.5" /> Input Nilai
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

      {/* Create / Edit Grade Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-800 dark:bg-[#111113] space-y-4 animate-scale-in">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                {modalMode === "create"
                  ? "Input Nilai Akademik Baru"
                  : `Ganti Nilai · ${editingRecord?.studentName}`}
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
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Peserta Didik</label>
                  <select
                    value={formStudentId}
                    onChange={(e) => setFormStudentId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                    required
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName} ({s.className})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Mata Pelajaran</label>
                <select
                  value={formSubject}
                  onChange={(e) => setFormSubject(e.target.value)}
                  className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                >
                  {INITIAL_SUBJECTS.map((sub) => (
                    <option key={sub.id} value={sub.name}>{sub.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Jenis Penilaian</label>
                  <select
                    value={formAssessment}
                    onChange={(e) => setFormAssessment(e.target.value as "UH1" | "UH2" | "PTS" | "PAS" | "TKA")}
                    className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <option value="UH1">UH1</option>
                    <option value="UH2">UH2</option>
                    <option value="TKA">TKA</option>
                    <option value="PTS">PTS</option>
                    <option value="PAS">PAS</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Nilai (0 - 100)</label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={formScore}
                    onChange={(e) => setFormScore(e.target.value)}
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
                  {modalMode === "create" ? "Simpan Nilai" : "Perbarui Nilai"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Aggregate Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Rata-rata Nilai", value: aggregates.avg, icon: BookOpen, color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50" },
          { label: "Nilai Tertinggi", value: aggregates.highest, icon: Award, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50" },
          { label: "Nilai Terendah", value: aggregates.lowest, icon: AlertCircle, color: "text-rose-600 bg-rose-50 dark:bg-rose-950/50" },
          { label: "Ketuntasan KKM (≥75)", value: `${aggregates.passingRate}%`, icon: CheckCircle2, color: "text-blue-600 bg-blue-50 dark:bg-blue-950/50" },
        ].map((s) => (
          <Card key={s.label} className="border border-zinc-200/70 shadow-xs">
            <CardContent className="p-3.5 flex items-center gap-3">
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${s.color}`}>
                <s.icon className="h-4 w-4" />
              </div>
              <div>
                <div className="text-base font-semibold text-zinc-900 dark:text-white">{s.value}</div>
                <div className="text-[11px] text-zinc-500">{s.label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
          <Input
            type="text"
            placeholder="Cari nama siswa, kelas, atau mata pelajaran..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9 h-8.5 text-xs"
          />
        </div>
        <select
          value={gradeFilter}
          onChange={(e) => {
            setGradeFilter(e.target.value);
            setClassFilter("");
            setPage(1);
          }}
          className="h-8.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
        >
          <option value="">Semua Tingkat</option>
          <option value="10">Kelas 10 (X)</option>
          <option value="11">Kelas 11 (XI)</option>
          <option value="12">Kelas 12 (XII)</option>
        </select>
        <select
          value={classFilter}
          onChange={(e) => {
            setClassFilter(e.target.value);
            setPage(1);
          }}
          className="h-8.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
        >
          <option value="">Semua Kelas</option>
          {INITIAL_CLASSES.filter((c) => !gradeFilter || c.gradeLevel === Number(gradeFilter)).map((c) => (
            <option key={c.id} value={c.name}>
              {c.name} ({c.major})
            </option>
          ))}
        </select>
        <select
          value={assessmentFilter}
          onChange={(e) => { setAssessmentFilter(e.target.value); setPage(1); }}
          className="h-8.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
        >
          <option value="">Semua Penilaian</option>
          <option value="UH1">Ulangan Harian 1</option>
          <option value="UH2">Ulangan Harian 2</option>
          <option value="TKA">Tryout / TKA</option>
          <option value="PTS">Penilaian Tengah Semester</option>
          <option value="PAS">Penilaian Akhir Semester</option>
        </select>
      </div>

      {/* Daftar Seluruh Siswa di Kelas Terpilih (36 siswa) */}
      {classFilter && (
        <Card className="border border-indigo-200/80 bg-indigo-50/30 dark:border-indigo-900/50 dark:bg-indigo-950/20">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
                  Daftar Seluruh Siswa Kelas {classFilter} ({students.filter((s) => s.className === classFilter).length} siswa)
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Menampilkan seluruh siswa terdaftar beserta rata-rata nilainya.
                </p>
              </div>
              {canWrite && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const firstInClass = students.find((s) => s.className === classFilter);
                    if (firstInClass) setFormStudentId(firstInClass.id);
                    openCreateModal();
                  }}
                  className="text-xs h-7"
                >
                  + Input Nilai Kelas Ini
                </Button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
              {students
                .filter((s) => s.className === classFilter && (!search || s.fullName.toLowerCase().includes(search.toLowerCase())))
                .map((s) => {
                  const stuRecords = records.filter((r) => r.studentId === s.id);
                  const avg = stuRecords.length
                    ? (stuRecords.reduce((a, r) => a + r.score, 0) / stuRecords.length).toFixed(1)
                    : s.gpa.toFixed(1);
                  return (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-zinc-900 dark:text-white truncate">{s.fullName}</div>
                        <div className="text-[10px] text-zinc-400">NISN {s.nisn} · {stuRecords.length} entri nilai</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={Number(avg) >= 75 ? "success" : "danger"} className="text-[10px]">
                          {avg}
                        </Badge>
                        {canWrite && (
                          <button
                            type="button"
                            onClick={() => {
                              setFormStudentId(s.id);
                              setModalMode("create");
                              setEditingRecord(null);
                            }}
                            className="text-[11px] font-medium text-indigo-600 hover:underline cursor-pointer"
                          >
                            +Nilai
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Table */}
      <Card className="shadow-xs border border-zinc-200/70 dark:border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60">
              <tr>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Nama Siswa</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Kelas</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Mata Pelajaran</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Jenis Penilaian</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Nilai</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Semester</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Tanggal</th>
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
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={canWrite ? 8 : 7} className="px-4 py-10 text-center">
                    <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-30 text-zinc-400" />
                    <span className="text-xs text-zinc-400">Tidak ada data nilai ditemukan.</span>
                  </td>
                </tr>
              ) : (
                records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40 transition-colors">
                    <td className="px-4 py-2.5 font-medium text-zinc-900 dark:text-zinc-100">{rec.studentName}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant="secondary">{rec.className}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-zinc-600 dark:text-zinc-400">{rec.subjectName}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant="outline">{rec.assessmentType}</Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <ScoreBadge score={rec.score} />
                    </td>
                    <td className="px-4 py-2.5 text-zinc-500">{rec.semester} · {rec.academicYear}</td>
                    <td className="px-4 py-2.5 text-zinc-400">{rec.assessedAt}</td>
                    {canWrite && (
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            title="Ganti Nilai"
                            onClick={() => openEditModal(rec)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-rose-500 hover:text-rose-600"
                              title="Hapus Nilai"
                              onClick={() => handleDelete(rec)}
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
        <div className="flex items-center justify-between border-t border-zinc-100 dark:border-zinc-800 px-4 py-2.5">
          <span className="text-xs text-zinc-500">Menampilkan {records.length} dari {meta.total} penilaian</span>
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
    </div>
  );
}
