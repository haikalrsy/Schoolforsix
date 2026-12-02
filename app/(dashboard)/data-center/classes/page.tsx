"use client";

import React, { useEffect, useState } from "react";
import {
  Search, Layers, BookOpen, Users, GraduationCap, Eye, X, Mail, Phone, ChevronLeft, ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  AcademicRecordItem,
  ClassItem,
  INITIAL_CLASSES,
  INITIAL_SUBJECTS,
  INITIAL_TEACHERS,
  StudentItem,
  TeacherItem,
} from "@/lib/data/mock-school-data";
import { ProfileInspectModal } from "@/components/data-center/profile-inspect-modal";

type ScoreTypeFilter = "ALL" | "UH" | "TKA" | "FINAL";

export default function ClassesAndSubjectsPage() {
  const [search, setSearch] = useState("");
  const [gradeLevelFilter, setGradeLevelFilter] = useState("");
  const [selectedClass, setSelectedClass] = useState<ClassItem | null>(INITIAL_CLASSES[6] || INITIAL_CLASSES[0]);

  const [allStudents, setAllStudents] = useState<(StudentItem & { avgScore?: number })[]>([]);
  const [allRecords, setAllRecords] = useState<AcademicRecordItem[]>([]);
  const [classStudents, setClassStudents] = useState<(StudentItem & { avgScore?: number })[]>([]);
  const [classRecords, setClassRecords] = useState<AcademicRecordItem[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [typeFilter, setTypeFilter] = useState<ScoreTypeFilter>("ALL");
  const [semFilter, setSemFilter] = useState<string>("ALL");
  const [studentSlide, setStudentSlide] = useState(0);

  const [inspectTarget, setInspectTarget] = useState<
    | { kind: "student"; data: StudentItem & { avgScore?: number } }
    | { kind: "teacher"; data: TeacherItem }
    | null
  >(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/v1/students?perPage=500").then((r) => r.json()),
      fetch("/api/v1/academics?perPage=500").then((r) => r.json()),
    ])
      .then(([stuJson, recJson]) => {
        if (stuJson?.success) setAllStudents(stuJson.data || []);
        if (recJson?.success) setAllRecords(recJson.data || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedClass) return;
    setLoadingDetail(true);
    setTypeFilter("ALL");
    setSemFilter("ALL");
    setStudentSlide(0);
    Promise.all([
      fetch(`/api/v1/students?search=${encodeURIComponent(selectedClass.name)}&perPage=100`).then((r) => r.json()),
      fetch(`/api/v1/academics?className=${encodeURIComponent(selectedClass.name)}&perPage=100`).then((r) => r.json()),
    ])
      .then(([stuJson, recJson]) => {
        if (stuJson?.success) {
          setClassStudents((stuJson.data || []).filter((s: StudentItem) => s.className === selectedClass.name));
        }
        if (recJson?.success) setClassRecords(recJson.data || []);
      })
      .finally(() => setLoadingDetail(false));
  }, [selectedClass]);

  const filteredClasses = INITIAL_CLASSES.filter((c) => {
    const q = search.toLowerCase();
    const matchQ = !q || c.name.toLowerCase().includes(q) || c.homeroomTeacher.toLowerCase().includes(q);
    const matchG = !gradeLevelFilter || c.gradeLevel === Number(gradeLevelFilter);
    return matchQ && matchG;
  });

  const filteredSubjects = INITIAL_SUBJECTS.filter((s) => {
    const q = search.toLowerCase();
    return !q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q) || s.teacherName.toLowerCase().includes(q);
  });

  const homeroomTeacherObj = selectedClass
    ? INITIAL_TEACHERS.find((t) =>
        t.fullName.toLowerCase().includes(selectedClass.homeroomTeacher.split(",")[0].toLowerCase())
      ) || INITIAL_TEACHERS[0]
    : null;

  const filteredRecords = classRecords.filter((r) => {
    const matchType =
      typeFilter === "ALL"
        ? true
        : typeFilter === "UH"
        ? r.assessmentType === "UH1" || r.assessmentType === "UH2"
        : typeFilter === "TKA"
        ? r.assessmentType === "TKA"
        : r.assessmentType === "PAS" || r.assessmentType === "PTS";
    const matchSem = semFilter === "ALL" || r.semester === semFilter;
    return matchType && matchSem;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-800">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Kelas, Wali Kelas &amp; Daftar Pelajaran
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Klik kartu kelas untuk melihat wali kelas, daftar siswa, dan semua nilai Semester 1–5.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
          <Input
            type="text"
            placeholder="Cari kelas, wali kelas, atau mata pelajaran..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-8.5 text-xs"
          />
        </div>
        <select
          value={gradeLevelFilter}
          onChange={(e) => setGradeLevelFilter(e.target.value)}
          className="h-8.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
        >
          <option value="">Semua Tingkat</option>
          <option value="10">Kelas X</option>
          <option value="11">Kelas XI</option>
          <option value="12">Kelas XII</option>
        </select>
      </div>

      {/* Classes Grid (Clickable!) */}
      <div>
        <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-3 flex items-center gap-2">
          <Layers className="h-4 w-4 text-indigo-500" />
          Pilih Kelas ({filteredClasses.length} kelas)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {filteredClasses.map((cls) => {
            const isSelected = selectedClass?.id === cls.id;
            return (
              <Card
                key={cls.id}
                onClick={() => setSelectedClass(cls)}
                className={`transition-all cursor-pointer ${
                  isSelected
                    ? "border-indigo-500 ring-2 ring-indigo-500/20 shadow-md"
                    : "border-zinc-200/70 hover:border-indigo-300"
                }`}
              >
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">{cls.name}</h3>
                    <Badge variant={["RPL", "DKV"].includes(cls.major) ? "indigo" : "secondary"} className="text-[10px]">
                      {cls.major}
                    </Badge>
                  </div>
                  <div className="space-y-1 text-xs text-zinc-500">
                    {(() => {
                      const countInClass = allStudents.filter((s) => s.className === cls.name).length;
                      const displayCount = allStudents.length > 0 ? countInClass : cls.studentCount;
                      return (
                        <div className="flex items-center gap-1.5">
                          <Users className="h-3 w-3" />
                          <span>{displayCount} siswa terdaftar</span>
                        </div>
                      );
                    })()}
                    <div className="flex items-center gap-1.5">
                      <BookOpen className="h-3 w-3" />
                      <span className="truncate">Wali: {cls.homeroomTeacher}</span>
                    </div>
                  </div>
                  <div className="pt-1 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                    <span className="text-[11px] text-zinc-400">Rata-rata Kelas</span>
                    {(() => {
                      const recsInClass = allRecords.filter((r) => r.className === cls.name);
                      const avg =
                        recsInClass.length > 0
                          ? recsInClass.reduce((sum, r) => sum + r.score, 0) / recsInClass.length
                          : cls.averageScore;
                      return (
                        <span className={`text-sm font-semibold ${avg >= 80 ? "text-emerald-600" : "text-amber-600"}`}>
                          {avg.toFixed(1)}
                        </span>
                      );
                    })()}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Selected Class Detail Panel */}
      {selectedClass && (
        <Card className="border-zinc-300/80 dark:border-white/15 animate-fade-up">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-zinc-700 dark:text-zinc-300" />
                Detail Kelas {selectedClass.name} ({selectedClass.major})
              </CardTitle>
              <CardDescription>
                Data wali kelas, siswa, serta nilai Semester 1–5 per tipe (UH, TKA, dan Ujian Akhir)
              </CardDescription>
            </div>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSelectedClass(null)}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Wali Kelas Card + Slideable Per-Line Roster */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
              {homeroomTeacherObj && (
                <div
                  onClick={() => setInspectTarget({ kind: "teacher", data: homeroomTeacherObj })}
                  className="rounded-xl border border-zinc-200/80 dark:border-white/10 bg-white/70 dark:bg-zinc-800/40 backdrop-blur-md p-4 flex items-center gap-3.5 cursor-pointer hover:border-zinc-400 transition-colors"
                >
                  <img
                    src={homeroomTeacherObj.gender === "M" ? "/images/char-male.jpg" : "/images/char-female.jpg"}
                    alt="Wali Kelas"
                    className="h-14 w-14 rounded-xl object-cover border border-zinc-200 bg-white shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Wali Kelas (Klik untuk lihat)
                    </span>
                    <div className="text-xs font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                      {homeroomTeacherObj.fullName}
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate">{homeroomTeacherObj.specialization}</div>
                    <div className="flex items-center gap-2 text-[10px] text-zinc-400">
                      <span className="inline-flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {homeroomTeacherObj.phone}</span>
                      <span className="inline-flex items-center gap-1 truncate"><Mail className="h-2.5 w-2.5" /> {homeroomTeacherObj.email}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Students in this Class (Per-line & Slideable) */}
              <div className="lg:col-span-2 rounded-xl border border-zinc-200/80 dark:border-white/10 bg-white/60 dark:bg-zinc-900/40 backdrop-blur-md p-3.5 space-y-2.5">
                {(() => {
                  const perSlide = 6;
                  const totalSlides = Math.max(1, Math.ceil(classStudents.length / perSlide));
                  const safeSlide = Math.min(studentSlide, totalSlides - 1);
                  const visibleStudents = classStudents.slice(
                    safeSlide * perSlide,
                    safeSlide * perSlide + perSlide
                  );

                  return (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                            Siswa di Kelas {selectedClass.name} ({classStudents.length} siswa)
                          </span>
                          <span className="block text-[11px] text-zinc-400">
                            Klik nama siswa untuk melihat profil &amp; gambar
                          </span>
                        </div>
                        {classStudents.length > perSlide && (
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 w-7 p-0"
                              disabled={safeSlide <= 0}
                              onClick={() => setStudentSlide((s) => Math.max(0, s - 1))}
                              aria-label="Slide sebelumnya"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" />
                            </Button>
                            <span className="text-[11px] font-medium tabular-nums text-zinc-600 dark:text-zinc-300 px-1.5">
                              {safeSlide + 1} / {totalSlides}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 w-7 p-0"
                              disabled={safeSlide >= totalSlides - 1}
                              onClick={() => setStudentSlide((s) => Math.min(totalSlides - 1, s + 1))}
                              aria-label="Slide berikutnya"
                            >
                              <ChevronRight className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>

                      {loadingDetail ? (
                        <div className="text-xs text-zinc-400 py-3">Memuat siswa...</div>
                      ) : classStudents.length === 0 ? (
                        <div className="text-xs text-zinc-400 py-3">Belum ada siswa tercatat untuk kelas ini.</div>
                      ) : (
                        <div className="divide-y divide-zinc-200/70 dark:divide-white/10 rounded-lg border border-zinc-200/70 dark:border-white/10 bg-white/75 dark:bg-zinc-900/60 overflow-hidden">
                          {visibleStudents.map((stu, idx) => (
                            <button
                              key={stu.id}
                              type="button"
                              onClick={() => setInspectTarget({ kind: "student", data: stu })}
                              className="w-full flex items-center justify-between gap-3 px-3 py-2 text-left hover:bg-zinc-100/80 dark:hover:bg-white/5 transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="text-[10px] font-mono text-zinc-400 w-5 shrink-0">
                                  {safeSlide * perSlide + idx + 1}.
                                </span>
                                <img
                                  src={stu.gender === "M" ? "/images/char-male.jpg" : "/images/char-female.jpg"}
                                  alt={stu.fullName}
                                  className="h-7 w-7 rounded-full object-cover border border-zinc-200 shrink-0"
                                />
                                <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                                  {stu.fullName}
                                </span>
                              </div>
                              <div className="flex items-center gap-3 shrink-0 text-[11px] text-zinc-500">
                                <span className="hidden sm:inline font-mono">NISN {stu.nisn}</span>
                                <span>Hadir {stu.attendancePct}%</span>
                                <Eye className="h-3.5 w-3.5 text-zinc-400" />
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Class Grades Semester 1-5 by Type */}
            <div className="space-y-3 pt-2 border-t border-zinc-200/70 dark:border-white/10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-zinc-950 dark:text-zinc-50">
                    Semua Nilai Kelas {selectedClass.name} (Semester 1 – 5)
                  </h3>
                  <p className="text-[11px] text-zinc-500">Pilih jenis penilaian untuk menyaring UH, TKA, atau Ujian Akhir.</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: "ALL", label: "Semua Tipe" },
                      { id: "UH", label: "Ulangan Harian (UH)" },
                      { id: "TKA", label: "Tryout / TKA" },
                      { id: "FINAL", label: "Ujian Akhir (PTS/PAS)" },
                    ] as { id: ScoreTypeFilter; label: string }[]
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTypeFilter(t.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                        typeFilter === t.id
                          ? "bg-indigo-600 text-white"
                          : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                  <select
                    value={semFilter}
                    onChange={(e) => setSemFilter(e.target.value)}
                    className="h-7 rounded-md border border-zinc-200 bg-white px-2 text-[11px] dark:border-zinc-700 dark:bg-zinc-800"
                  >
                    <option value="ALL">Semua Semester (1–5)</option>
                    <option value="Sem 1">Semester 1</option>
                    <option value="Sem 2">Semester 2</option>
                    <option value="Sem 3">Semester 3</option>
                    <option value="Sem 4">Semester 4</option>
                    <option value="Sem 5">Semester 5</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-zinc-200/80 dark:border-white/10">
                <table className="w-full text-xs">
                  <thead className="bg-zinc-50/80 dark:bg-zinc-900/60 border-b border-zinc-200/70 dark:border-white/10">
                    <tr>
                      <th className="px-3.5 py-2 text-left text-[11px] font-medium text-zinc-500">Semester</th>
                      <th className="px-3.5 py-2 text-left text-[11px] font-medium text-zinc-500">Siswa</th>
                      <th className="px-3.5 py-2 text-left text-[11px] font-medium text-zinc-500">Mata Pelajaran</th>
                      <th className="px-3.5 py-2 text-left text-[11px] font-medium text-zinc-500">Tipe</th>
                      <th className="px-3.5 py-2 text-right text-[11px] font-medium text-zinc-500">Nilai</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {filteredRecords.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-zinc-400">
                          Belum ada nilai untuk filter semester/tipe ini di kelas {selectedClass.name}.
                        </td>
                      </tr>
                    ) : (
                      filteredRecords.map((rec) => (
                        <tr key={rec.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30">
                          <td className="px-3.5 py-2 text-zinc-500">{rec.semester}</td>
                          <td className="px-3.5 py-2 font-medium text-zinc-900 dark:text-zinc-100">{rec.studentName}</td>
                          <td className="px-3.5 py-2 text-zinc-600 dark:text-zinc-400">{rec.subjectName}</td>
                          <td className="px-3.5 py-2">
                            <Badge variant={rec.assessmentType === "TKA" ? "indigo" : "outline"}>{rec.assessmentType}</Badge>
                          </td>
                          <td className="px-3.5 py-2 text-right font-semibold text-indigo-600 dark:text-indigo-400">
                            {rec.score} ({rec.letterGrade})
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Subjects Table */}
      <div>
        <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-3 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-indigo-500" />
          Mata Pelajaran Kurikulum ({filteredSubjects.length} mapel)
        </h2>
        <Card className="shadow-xs border border-zinc-200/70 dark:border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60">
                <tr>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase">Kode</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase">Nama Mata Pelajaran</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase">Kategori</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase">KKM</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase">Guru Pengampu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {filteredSubjects.map((sub) => (
                  <tr key={sub.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-zinc-500">{sub.code}</td>
                    <td className="px-4 py-2.5 font-medium text-zinc-900 dark:text-zinc-100">{sub.name}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant={sub.category === "SCIENCE" ? "indigo" : sub.category === "SOCIAL" ? "warning" : "secondary"}>
                        {sub.category === "SCIENCE" ? "Kejuruan IT/Desain" : sub.category === "SOCIAL" ? "Kejuruan Bisnis" : "Umum"}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-zinc-600">{sub.passingGrade}</td>
                    <td className="px-4 py-2.5 text-zinc-600 dark:text-zinc-400">{sub.teacherName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <ProfileInspectModal target={inspectTarget} onClose={() => setInspectTarget(null)} />
    </div>
  );
}
