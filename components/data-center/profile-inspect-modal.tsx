"use client";

import React, { useEffect, useState } from "react";
import { X, Mail, Phone, Award, BookOpen, GraduationCap, Calendar, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AcademicRecordItem, INITIAL_CLASSES, StudentItem, TeacherItem } from "@/lib/data/mock-school-data";

type InspectTarget =
  | { kind: "student"; data: StudentItem & { avgScore?: number } }
  | { kind: "teacher"; data: TeacherItem };

interface ProfileInspectModalProps {
  target: InspectTarget | null;
  onClose: () => void;
}

type TypeFilter = "ALL" | "UH" | "TKA" | "FINAL";

export function ProfileInspectModal({ target, onClose }: ProfileInspectModalProps) {
  const [records, setRecords] = useState<AcademicRecordItem[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [semFilter, setSemFilter] = useState<string>("ALL");
  const [tilt, setTilt] = useState<{ rx: number; ry: number; tx: number; ty: number }>({
    rx: 0,
    ry: 0,
    tx: 0,
    ty: 0,
  });

  useEffect(() => {
    if (!target || target.kind !== "student") {
      setRecords([]);
      return;
    }
    setTypeFilter("ALL");
    setSemFilter("ALL");
    setLoadingRecords(true);
    fetch(`/api/v1/academics?studentId=${encodeURIComponent(target.data.id)}&perPage=50`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setRecords(json.data || []);
      })
      .finally(() => setLoadingRecords(false));
  }, [target]);

  if (!target) return null;

  const isMale = target.data.gender === "M";
  const avatarSrc = isMale ? "/images/char-male-3d.png" : "/images/char-female-3d.png";

  const handleMouseMove3D = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 26).toFixed(2)),
      ry: Number((x * 32).toFixed(2)),
      tx: Number((x * 16).toFixed(2)),
      ty: Number((y * 12).toFixed(2)),
    });
  };

  const resetTilt3D = () => setTilt({ rx: 0, ry: 0, tx: 0, ty: 0 });

  const filteredRecords = records.filter((r) => {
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/80 bg-white/80 backdrop-blur-2xl shadow-2xl dark:border-white/15 dark:bg-zinc-900/85 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
        onMouseMove={handleMouseMove3D}
        onMouseLeave={resetTilt3D}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-zinc-200/70 dark:border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {target.kind === "student" ? "Preview Profil & Nilai Siswa" : "Preview Profil Guru"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 cursor-pointer"
            aria-label="Tutup preview"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: Large Centered 3D Character (No BG) + Details Below */}
        <div className="p-5 space-y-5">
          {/* Centered Large 3D Character Showcase */}
          <div className="flex flex-col items-center text-center space-y-2.5 pt-1">
            <div
              className="relative flex flex-col items-center justify-center select-none"
              style={{ perspective: "900px" }}
              title="Gerakkan kursor di mana saja untuk mengikuti arah kursor"
            >
              <div
                className="transition-transform duration-150 ease-out"
                style={{
                  transform: `translate3d(${tilt.tx}px, ${tilt.ty}px, 24px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale3d(1.04, 1.04, 1.04)`,
                  transformStyle: "preserve-3d",
                }}
              >
                <img
                  src={avatarSrc}
                  alt={isMale ? "Karakter 3D Laki-laki SMKN 46" : "Karakter 3D Perempuan SMKN 46"}
                  className="h-60 w-60 sm:h-68 sm:w-68 object-contain pointer-events-none select-none drop-shadow-[0_22px_28px_rgba(0,0,0,0.18)]"
                />
              </div>
              <div className="h-3.5 w-40 rounded-full bg-zinc-900/15 dark:bg-black/50 blur-md -mt-3 pointer-events-none" />
            </div>

            <div>
              <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                {target.data.fullName}
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                {isMale ? "Laki-laki" : "Perempuan"} ·{" "}
                {target.kind === "student" ? target.data.className : target.data.specialization}
              </p>
            </div>
            {target.kind === "student" ? (
              <div className="flex flex-wrap justify-center gap-1.5">
                <Badge variant="indigo">{target.data.major}</Badge>
                <Badge variant="success">{target.data.academicStatus}</Badge>
              </div>
            ) : (
              <Badge variant="indigo">{target.data.employmentStatus}</Badge>
            )}
          </div>

          {/* Info & Grades */}
          <div className="space-y-4">
            {target.kind === "student" ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-lg border border-zinc-200/70 dark:border-white/10 p-2.5">
                    <span className="text-[10px] text-zinc-400 block">NISN / NIS</span>
                    <span className="text-xs font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                      {target.data.nisn}
                    </span>
                  </div>
                  <div className="rounded-lg border border-zinc-200/70 dark:border-white/10 p-2.5">
                    <span className="text-[10px] text-zinc-400 block">Kelas</span>
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {target.data.className}
                    </span>
                  </div>
                  <div className="rounded-lg border border-zinc-200/70 dark:border-white/10 p-2.5">
                    <span className="text-[10px] text-zinc-400 block">Rata-rata</span>
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {(target.data.avgScore ?? target.data.gpa).toFixed(1)}
                    </span>
                  </div>
                  <div className="rounded-lg border border-zinc-200/70 dark:border-white/10 p-2.5">
                    <span className="text-[10px] text-zinc-400 block">Kehadiran</span>
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {target.data.attendancePct}%
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5" /> {target.data.email}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> {target.data.birthPlace}, {target.data.birthDate}
                  </span>
                </div>

                {/* Grades Semester 1-5 */}
                <div className="space-y-2.5 pt-2 border-t border-zinc-200/70 dark:border-white/10">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
                      Riwayat Nilai Semester 1 – 5
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: "ALL", label: "Semua" },
                          { id: "UH", label: "UH" },
                          { id: "TKA", label: "TKA" },
                          { id: "FINAL", label: "Ujian Akhir" },
                        ] as { id: TypeFilter; label: string }[]
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTypeFilter(t.id)}
                          className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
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
                        className="h-6.5 rounded-md border border-zinc-200 bg-white px-1.5 text-[11px] dark:border-zinc-700 dark:bg-zinc-800"
                      >
                        <option value="ALL">Sem 1–5</option>
                        <option value="Sem 1">Sem 1</option>
                        <option value="Sem 2">Sem 2</option>
                        <option value="Sem 3">Sem 3</option>
                        <option value="Sem 4">Sem 4</option>
                        <option value="Sem 5">Sem 5</option>
                      </select>
                    </div>
                  </div>

                  <div className="max-h-48 overflow-y-auto rounded-lg border border-zinc-200/70 dark:border-white/10">
                    {loadingRecords ? (
                      <div className="p-4 text-center text-xs text-zinc-400">Memuat nilai...</div>
                    ) : filteredRecords.length === 0 ? (
                      <div className="p-4 text-center text-xs text-zinc-400">
                        Belum ada nilai pada filter tipe/semester ini.
                      </div>
                    ) : (
                      <table className="w-full text-xs">
                        <thead className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200/70 dark:border-white/10">
                          <tr>
                            <th className="px-3 py-1.5 text-left text-[10px] font-medium text-zinc-500">Semester</th>
                            <th className="px-3 py-1.5 text-left text-[10px] font-medium text-zinc-500">Mapel</th>
                            <th className="px-3 py-1.5 text-left text-[10px] font-medium text-zinc-500">Tipe</th>
                            <th className="px-3 py-1.5 text-right text-[10px] font-medium text-zinc-500">Nilai</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                          {filteredRecords.map((rec) => (
                            <tr key={rec.id}>
                              <td className="px-3 py-1.5 text-zinc-500">{rec.semester}</td>
                              <td className="px-3 py-1.5 font-medium text-zinc-800 dark:text-zinc-200">{rec.subjectName}</td>
                              <td className="px-3 py-1.5">
                                <Badge variant="outline" className="text-[10px]">{rec.assessmentType}</Badge>
                              </td>
                              <td className="px-3 py-1.5 text-right font-semibold text-indigo-600 dark:text-indigo-400">
                                {rec.score} ({rec.letterGrade})
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </>
            ) : (
              /* Teacher Profile Details */
              (() => {
                const firstName = target.data.fullName.split(",")[0].toLowerCase();
                const walasClasses = INITIAL_CLASSES.filter((c) =>
                  c.homeroomTeacher.toLowerCase().includes(firstName)
                ).map((c) => c.name);
                const isWalas = walasClasses.length > 0;

                return (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/50 dark:border-indigo-500/20 dark:bg-indigo-950/30 p-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500 block">
                          Status Wali Kelas
                        </span>
                        <span className="text-xs font-semibold text-zinc-950 dark:text-zinc-50">
                          {isWalas
                            ? `Wali Kelas ${walasClasses.join(", ")}`
                            : "Bukan Wali Kelas (Guru Pengampu)"}
                        </span>
                      </div>
                      <Badge variant={isWalas ? "success" : "secondary"}>
                        {isWalas ? "Wali Kelas" : "Guru Pengampu"}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="rounded-lg border border-zinc-200/70 dark:border-white/10 p-3">
                        <span className="text-[10px] text-zinc-400 block">NIP</span>
                        <span className="text-xs font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                          {target.data.nip}
                        </span>
                      </div>
                      <div className="rounded-lg border border-zinc-200/70 dark:border-white/10 p-3">
                        <span className="text-[10px] text-zinc-400 block">Guru Mata Pelajaran / Jurusan</span>
                        <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {target.data.specialization}
                        </span>
                      </div>
                      <div className="rounded-lg border border-zinc-200/70 dark:border-white/10 p-3 flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 text-zinc-400" />
                        <span className="text-xs text-zinc-700 dark:text-zinc-300 truncate">{target.data.email}</span>
                      </div>
                      <div className="rounded-lg border border-zinc-200/70 dark:border-white/10 p-3 flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-zinc-400" />
                        <span className="text-xs text-zinc-700 dark:text-zinc-300">{target.data.phone}</span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-zinc-200/70 dark:border-white/10 p-3.5 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        <GraduationCap className="h-4 w-4 text-indigo-600" />
                        Kelas yang Diajar
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {target.data.assignedClasses.map((cls) => (
                          <Badge key={cls} variant="indigo">{cls}</Badge>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/70 dark:border-white/10 p-3 text-xs text-zinc-600 dark:text-zinc-300 flex items-center gap-2">
                      <Award className="h-4 w-4 shrink-0 text-indigo-600" />
                      <span>Tenaga Pendidik SMKN 46 Jakarta · Status: {target.data.employmentStatus}</span>
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
