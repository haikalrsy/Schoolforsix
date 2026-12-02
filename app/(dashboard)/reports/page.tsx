"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FileSpreadsheet, FileText, Sparkles, Download, Calendar, CheckCircle2, RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AcademicRecordItem,
  FacilityItem,
  INITIAL_ACHIEVEMENTS,
  INITIAL_CLASSES,
  INITIAL_SCHOOL,
  StudentItem,
} from "@/lib/data/mock-school-data";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

type ReportType = "ACADEMIC" | "FACILITY" | "ACHIEVEMENT" | "EXECUTIVE";
type LiveStudent = StudentItem & { avgScore?: number };

const MAJOR_LABELS: Record<string, string> = {
  BR: "Bisnis Retail",
  MP: "Manajemen Perkantoran",
  AK: "Akuntansi",
  DKV: "Desain Komunikasi Visual",
  RPL: "Rekayasa Perangkat Lunak",
};

export default function ReportsPage() {
  const [reportType, setReportType] = useState<ReportType>("ACADEMIC");
  const [academicYear, setAcademicYear] = useState("2024/2025 Ganjil");
  // Scope: "ALL" | "GRADE_10" | "GRADE_11" | "GRADE_12" | exact class name like "XII-RPL-1"
  const [scopeFilter, setScopeFilter] = useState<string>("ALL");
  const [exportSuccess, setExportSuccess] = useState("");

  // Live data fetched from API (real-time synced with CRUD)
  const [liveStudents, setLiveStudents] = useState<LiveStudent[]>([]);
  const [liveRecords, setLiveRecords] = useState<AcademicRecordItem[]>([]);
  const [liveFacilities, setLiveFacilities] = useState<FacilityItem[]>([]);
  const [loadingLive, setLoadingLive] = useState(true);

  const loadLiveReportData = useCallback(async () => {
    setLoadingLive(true);
    try {
      const [stuRes, recRes, facRes] = await Promise.all([
        fetch("/api/v1/students?perPage=100"),
        fetch("/api/v1/academics?perPage=200"),
        fetch("/api/v1/facilities?perPage=100"),
      ]);
      const [stuJson, recJson, facJson] = await Promise.all([
        stuRes.json(),
        recRes.json(),
        facRes.json(),
      ]);
      if (stuJson?.success) setLiveStudents(stuJson.data || []);
      if (recJson?.success) setLiveRecords(recJson.data || []);
      if (facJson?.success) setLiveFacilities(facJson.data || []);
    } finally {
      setLoadingLive(false);
    }
  }, []);

  useEffect(() => {
    loadLiveReportData();
  }, [loadLiveReportData]);

  // Real-time per-student average (from live academic records, fallback to student gpa)
  const studentRowsLive = useMemo(() => {
    return liveStudents.map((stu) => {
      const recs = liveRecords.filter((r) => r.studentId === stu.id);
      const avg =
        recs.length > 0
          ? parseFloat((recs.reduce((s, r) => s + r.score, 0) / recs.length).toFixed(1))
          : parseFloat(Number(stu.avgScore ?? stu.gpa).toFixed(1));
      return {
        id: stu.id,
        nisn: stu.nisn,
        fullName: stu.fullName,
        className: stu.className,
        gradeLevel: stu.gradeLevel,
        major: MAJOR_LABELS[stu.major] || stu.major,
        averageScore: avg,
        attendancePct: stu.attendancePct,
        kkmStatus: avg >= 75 ? "Memenuhi KKM (≥75)" : "Perlu Pendampingan",
      };
    });
  }, [liveStudents, liveRecords]);

  // Determine whether scope is a specific class (e.g., "XII-RPL-1") vs summary ("ALL" / "GRADE_10/11/12")
  const isSpecificClass = !["ALL", "GRADE_10", "GRADE_11", "GRADE_12"].includes(scopeFilter);

  // Real-time class summary rows
  const classSummaryRows = useMemo(() => {
    const classes = INITIAL_CLASSES.filter((c) => {
      if (scopeFilter === "GRADE_10") return c.gradeLevel === 10;
      if (scopeFilter === "GRADE_11") return c.gradeLevel === 11;
      if (scopeFilter === "GRADE_12") return c.gradeLevel === 12;
      if (isSpecificClass) return c.name === scopeFilter;
      return true;
    });

    return classes
      .map((cls) => {
        const stuInClass = studentRowsLive.filter((s) => s.className === cls.name);
        const realAvg =
          stuInClass.length > 0
            ? parseFloat(
                (stuInClass.reduce((sum, s) => sum + s.averageScore, 0) / stuInClass.length).toFixed(1)
              )
            : cls.averageScore;
        return {
          className: cls.name,
          gradeLevel: cls.gradeLevel,
          major: MAJOR_LABELS[cls.major] || cls.major,
          homeroomTeacher: cls.homeroomTeacher,
          studentCount: stuInClass.length > 0 ? stuInClass.length : cls.studentCount,
          averageScore: realAvg,
          kkmStatus: realAvg >= 75 ? "Memenuhi KKM (≥75)" : "Perlu Pendampingan",
        };
      })
      .sort((a, b) => b.averageScore - a.averageScore);
  }, [scopeFilter, isSpecificClass, studentRowsLive]);

  const specificClassStudents = useMemo(() => {
    if (!isSpecificClass) return [];
    return studentRowsLive
      .filter((s) => s.className === scopeFilter)
      .sort((a, b) => b.averageScore - a.averageScore);
  }, [isSpecificClass, scopeFilter, studentRowsLive]);

  const overallRealAvg = useMemo(() => {
    const source = isSpecificClass ? specificClassStudents : classSummaryRows;
    if (!source.length) return "0.0";
    const sum = source.reduce((acc, r) => acc + r.averageScore, 0);
    return (sum / source.length).toFixed(1);
  }, [isSpecificClass, specificClassStudents, classSummaryRows]);

  const facilityCounts = useMemo(() => {
    const good = liveFacilities.filter((f) => f.conditionStatus === "GOOD").length;
    const minor = liveFacilities.filter((f) => f.conditionStatus === "MINOR_DAMAGE").length;
    const heavy = liveFacilities.filter((f) => f.conditionStatus === "HEAVY_DAMAGE").length;
    return { total: liveFacilities.length, good, minor, heavy };
  }, [liveFacilities]);

  const scopeTitleSuffix =
    scopeFilter === "ALL"
      ? "Seluruh Kelas (Rangkuman)"
      : scopeFilter === "GRADE_10"
      ? "Semua Kelas X (Rangkuman)"
      : scopeFilter === "GRADE_11"
      ? "Semua Kelas XI (Rangkuman)"
      : scopeFilter === "GRADE_12"
      ? "Semua Kelas XII (Rangkuman)"
      : `Kelas ${scopeFilter} (Detail Siswa)`;

  const reportSummaries: Record<ReportType, { title: string; summary: string; rowsCount: number }> = {
    ACADEMIC: {
      title: `Laporan Nilai Akademik — ${scopeTitleSuffix}`,
      summary: isSpecificClass
        ? `Data real-time kelas ${scopeFilter} (${specificClassStudents.length} siswa terdata) menunjukkan rata-rata kelas sebesar ${overallRealAvg}. Seluruh angka dihitung langsung dari data siswa dan nilai terkini.`
        : `Rangkuman real-time ${scopeTitleSuffix} (${classSummaryRows.length} kelas) mencatat rata-rata nilai ${overallRealAvg}. Seluruh perubahan nilai di menu Data Siswa atau Daftar Nilai langsung tersinkronisasi di sini.`,
      rowsCount: isSpecificClass ? specificClassStudents.length : classSummaryRows.length,
    },
    EXECUTIVE: {
      title: `Ringkasan Sekolah — ${scopeTitleSuffix}`,
      summary: `${INITIAL_SCHOOL.name} mencatat rata-rata nilai ${overallRealAvg} dari ${liveStudents.length} siswa aktif terdata, serta ${facilityCounts.good} dari ${facilityCounts.total} fasilitas dalam kondisi baik.`,
      rowsCount: classSummaryRows.length,
    },
    FACILITY: {
      title: "Laporan Kondisi Ruang & Fasilitas (Real-Time)",
      summary: `Dari ${facilityCounts.total} ruang dan fasilitas terkini: ${facilityCounts.good} Baik, ${facilityCounts.minor} Rusak Ringan, dan ${facilityCounts.heavy} Rusak Berat.`,
      rowsCount: liveFacilities.length,
    },
    ACHIEVEMENT: {
      title: "Laporan Prestasi Siswa SMKN 46",
      summary:
        "Siswa berhasil meraih 4 prestasi tingkat kota hingga nasional: Juara 1 LKS Web Technologies DKI Jakarta (RPL), Juara 2 Olimpiade Akuntansi Nasional SMK (AK), Juara 1 Basket O2SN, dan Medali Perak LKS DKV.",
      rowsCount: INITIAL_ACHIEVEMENTS.length,
    },
  };

  const activeSummary = reportSummaries[reportType];

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();
    let sheetData: Record<string, unknown>[] = [];

    if (reportType === "ACADEMIC") {
      if (isSpecificClass) {
        sheetData = specificClassStudents.map((s) => ({
          NISN: s.nisn,
          Nama_Siswa: s.fullName,
          Kelas: s.className,
          Jurusan: s.major,
          Rata_Rata_Nilai: s.averageScore,
          Kehadiran_Pct: s.attendancePct,
          Status_KKM: s.kkmStatus,
        }));
      } else {
        sheetData = classSummaryRows.map((c) => ({
          Kelas: c.className,
          Jurusan: c.major,
          Wali_Kelas: c.homeroomTeacher,
          Jumlah_Siswa: c.studentCount,
          Rata_Rata_Nilai: c.averageScore,
          Status_KKM: c.kkmStatus,
        }));
      }
    } else if (reportType === "EXECUTIVE") {
      sheetData = classSummaryRows.map((c) => ({
        Kelas: c.className,
        Jurusan: c.major,
        Wali_Kelas: c.homeroomTeacher,
        Jumlah_Siswa: c.studentCount,
        Rata_Rata_Nilai: c.averageScore,
      }));
    } else if (reportType === "FACILITY") {
      sheetData = liveFacilities.map((f) => ({
        Kode: f.code,
        Nama_Fasilitas: f.name,
        Kategori: f.category,
        Lokasi: f.location,
        Kondisi: f.conditionStatus,
        Kapasitas: f.capacity,
      }));
    } else {
      sheetData = INITIAL_ACHIEVEMENTS.map((a) => ({
        Siswa: a.studentName,
        Kelas: a.className,
        Judul_Prestasi: a.title,
        Kategori: a.category,
        Tingkat: a.level,
        Peringkat: a.rank,
        Tanggal: a.awardedDate,
      }));
    }

    const ws = XLSX.utils.json_to_sheet(sheetData);
    XLSX.utils.book_append_sheet(wb, ws, reportType);
    XLSX.writeFile(wb, `SMKN46_${reportType}_${scopeFilter}_${new Date().toISOString().split("T")[0]}.xlsx`);
    setExportSuccess(`File Excel (.xlsx) untuk ${activeSummary.title} berhasil diunduh.`);
    setTimeout(() => setExportSuccess(""), 4000);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(15);
    doc.text(INITIAL_SCHOOL.name, 14, 18);
    doc.setFontSize(11);
    doc.text(`${activeSummary.title} (${academicYear})`, 14, 25);
    doc.setFontSize(9);
    doc.setTextColor(90);
    const splitSummary = doc.splitTextToSize(`Ringkasan: ${activeSummary.summary}`, 180);
    doc.text(splitSummary, 14, 33);

    const startY = 33 + splitSummary.length * 4.5 + 4;

    if (reportType === "ACADEMIC") {
      if (isSpecificClass) {
        autoTable(doc, {
          startY,
          head: [["NISN", "Nama Siswa", "Kelas", "Rata-rata Nilai", "Kehadiran", "Status KKM"]],
          body: specificClassStudents.map((s) => [
            s.nisn,
            s.fullName,
            s.className,
            s.averageScore,
            `${s.attendancePct}%`,
            s.kkmStatus,
          ]),
        });
      } else {
        autoTable(doc, {
          startY,
          head: [["Kelas", "Jurusan", "Wali Kelas", "Siswa", "Rata-rata Nilai", "Status KKM"]],
          body: classSummaryRows.map((c) => [
            c.className,
            c.major,
            c.homeroomTeacher,
            c.studentCount,
            c.averageScore,
            c.kkmStatus,
          ]),
        });
      }
    } else if (reportType === "EXECUTIVE") {
      autoTable(doc, {
        startY,
        head: [["Kelas", "Jurusan", "Wali Kelas", "Siswa", "Rata-rata Nilai"]],
        body: classSummaryRows.map((c) => [c.className, c.major, c.homeroomTeacher, c.studentCount, c.averageScore]),
      });
    } else if (reportType === "FACILITY") {
      autoTable(doc, {
        startY,
        head: [["Kode", "Fasilitas", "Lokasi", "Kondisi", "Kapasitas"]],
        body: liveFacilities.map((f) => [f.code, f.name, f.location, f.conditionStatus, f.capacity]),
      });
    } else {
      autoTable(doc, {
        startY,
        head: [["Siswa", "Kelas", "Prestasi", "Tingkat", "Peringkat"]],
        body: INITIAL_ACHIEVEMENTS.map((a) => [a.studentName, a.className, a.title, a.level, a.rank]),
      });
    }

    doc.save(`SMKN46_${reportType}_${scopeFilter}_${new Date().toISOString().split("T")[0]}.pdf`);
    setExportSuccess(`Dokumen PDF resmi untuk ${activeSummary.title} berhasil dibuat.`);
    setTimeout(() => setExportSuccess(""), 4000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-800">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Cetak Laporan Sekolah (Real-Time)
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Angka selalu sinkron dengan Data Siswa &amp; Daftar Nilai terkini. Pilih per kelas atau rangkuman per tingkat.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadLiveReportData} isLoading={loadingLive} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            Sinkronkan
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportExcel} className="gap-1.5">
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            Unduh Excel (.xlsx)
          </Button>
          <Button size="sm" onClick={handleExportPDF} className="gap-1.5">
            <Download className="h-3.5 w-3.5" />
            Unduh PDF Resmi
          </Button>
        </div>
      </div>

      {exportSuccess && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{exportSuccess}</span>
        </div>
      )}

      {/* Report Configuration */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Pilih Jenis Laporan</CardTitle>
            <CardDescription>Pilih laporan yang ingin ditampilkan dan diunduh.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2">
            {(["ACADEMIC", "EXECUTIVE", "FACILITY", "ACHIEVEMENT"] as ReportType[]).map((type) => (
              <button
                key={type}
                onClick={() => setReportType(type)}
                className={`rounded-lg border p-3 text-left text-xs transition-all cursor-pointer ${
                  reportType === type
                    ? "border-indigo-600 bg-indigo-50/70 text-indigo-900 font-semibold dark:bg-indigo-950/50 dark:text-indigo-200"
                    : "border-zinc-200 hover:border-zinc-300 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400"
                }`}
              >
                {type === "ACADEMIC" && "Laporan Nilai Akademik"}
                {type === "EXECUTIVE" && "Ringkasan Sekolah"}
                {type === "FACILITY" && "Laporan Fasilitas"}
                {type === "ACHIEVEMENT" && "Laporan Prestasi"}
              </button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cakupan Kelas &amp; Periode</CardTitle>
            <CardDescription>
              Pilih rangkuman semua kelas/tingkat, atau pilih 1 kelas spesifik untuk rincian siswa.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <select
                value={scopeFilter}
                onChange={(e) => setScopeFilter(e.target.value)}
                className="h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
              >
                <option value="ALL">Semua Kelas (Rangkuman)</option>
                <option value="GRADE_10">Semua Kelas X (Rangkuman)</option>
                <option value="GRADE_11">Semua Kelas XI (Rangkuman)</option>
                <option value="GRADE_12">Semua Kelas XII (Rangkuman)</option>
                <optgroup label="Per Kelas Spesifik (Rincian Siswa)">
                  {INITIAL_CLASSES.map((c) => (
                    <option key={c.id} value={c.name}>
                      Kelas {c.name} saja
                    </option>
                  ))}
                </optgroup>
              </select>

              <div className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-zinc-400 shrink-0" />
                <select
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="flex-1 h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <option value="2024/2025 Ganjil">TA 2024/2025 · Ganjil</option>
                  <option value="2023/2024 Genap">TA 2023/2024 · Genap</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-500 pt-1">
              <span>Total Siswa Terdata: <strong>{liveStudents.length}</strong></span>
              <span>Jumlah Baris Laporan: <strong>{activeSummary.rowsCount} baris</strong></span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live Preview */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-indigo-600" />
              Pratinjau Dokumen: {activeSummary.title}
            </CardTitle>
            <CardDescription>{INITIAL_SCHOOL.name} · {academicYear}</CardDescription>
          </div>
          <Badge variant="indigo" className="gap-1">
            <Sparkles className="h-3 w-3" />
            Data Real-Time
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 p-4 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
            <strong className="text-indigo-700 dark:text-indigo-400 block mb-1">Ringkasan Laporan:</strong>
            {activeSummary.summary}
          </div>

          {/* Preview Table */}
          {reportType === "ACADEMIC" && (
            <div className="overflow-x-auto rounded-lg border border-zinc-200/80 dark:border-zinc-800">
              {isSpecificClass ? (
                <table className="w-full text-xs">
                  <thead className="bg-zinc-50/80 dark:bg-zinc-900/60 border-b border-zinc-200/80 dark:border-zinc-800">
                    <tr>
                      <th className="px-3.5 py-2 text-left text-[11px] font-medium text-zinc-500 uppercase">NISN</th>
                      <th className="px-3.5 py-2 text-left text-[11px] font-medium text-zinc-500 uppercase">Nama Siswa</th>
                      <th className="px-3.5 py-2 text-left text-[11px] font-medium text-zinc-500 uppercase">Kelas</th>
                      <th className="px-3.5 py-2 text-right text-[11px] font-medium text-zinc-500 uppercase">Rata-rata Nilai</th>
                      <th className="px-3.5 py-2 text-right text-[11px] font-medium text-zinc-500 uppercase">Hadir</th>
                      <th className="px-3.5 py-2 text-left text-[11px] font-medium text-zinc-500 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {specificClassStudents.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-6 text-center text-zinc-400">
                          Belum ada siswa terdata di kelas {scopeFilter}.
                        </td>
                      </tr>
                    ) : (
                      specificClassStudents.map((stu) => (
                        <tr key={stu.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40">
                          <td className="px-3.5 py-2 font-mono text-zinc-500">{stu.nisn}</td>
                          <td className="px-3.5 py-2 font-medium text-zinc-900 dark:text-zinc-100">{stu.fullName}</td>
                          <td className="px-3.5 py-2 text-zinc-600 dark:text-zinc-400">{stu.className}</td>
                          <td className="px-3.5 py-2 text-right font-semibold text-indigo-600 dark:text-indigo-400">
                            {stu.averageScore}
                          </td>
                          <td className="px-3.5 py-2 text-right text-zinc-600 dark:text-zinc-400">{stu.attendancePct}%</td>
                          <td className="px-3.5 py-2">
                            <Badge variant={stu.averageScore >= 75 ? "success" : "warning"}>{stu.kkmStatus}</Badge>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-xs">
                  <thead className="bg-zinc-50/80 dark:bg-zinc-900/60 border-b border-zinc-200/80 dark:border-zinc-800">
                    <tr>
                      <th className="px-3.5 py-2 text-left text-[11px] font-medium text-zinc-500 uppercase">Kelas</th>
                      <th className="px-3.5 py-2 text-left text-[11px] font-medium text-zinc-500 uppercase">Jurusan</th>
                      <th className="px-3.5 py-2 text-left text-[11px] font-medium text-zinc-500 uppercase">Wali Kelas</th>
                      <th className="px-3.5 py-2 text-center text-[11px] font-medium text-zinc-500 uppercase">Siswa Terdata</th>
                      <th className="px-3.5 py-2 text-right text-[11px] font-medium text-zinc-500 uppercase">Rata-rata Nilai</th>
                      <th className="px-3.5 py-2 text-left text-[11px] font-medium text-zinc-500 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {classSummaryRows.map((row) => (
                      <tr key={row.className} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40">
                        <td className="px-3.5 py-2 font-medium text-zinc-900 dark:text-zinc-100">{row.className}</td>
                        <td className="px-3.5 py-2 text-zinc-600 dark:text-zinc-400">{row.major}</td>
                        <td className="px-3.5 py-2 text-zinc-600 dark:text-zinc-400">{row.homeroomTeacher}</td>
                        <td className="px-3.5 py-2 text-center text-zinc-600 dark:text-zinc-400">{row.studentCount}</td>
                        <td className="px-3.5 py-2 text-right font-semibold text-indigo-600 dark:text-indigo-400">
                          {row.averageScore}
                        </td>
                        <td className="px-3.5 py-2">
                          <Badge variant={row.averageScore >= 75 ? "success" : "warning"}>{row.kkmStatus}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
