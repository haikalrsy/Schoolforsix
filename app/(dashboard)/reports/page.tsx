"use client";

import React, { useState } from "react";
import {
  FileCheck2, FileSpreadsheet, FileText, Sparkles, Download, Calendar, CheckCircle2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  INITIAL_STUDENTS,
  INITIAL_CLASSES,
  INITIAL_ACADEMIC_RECORDS,
  INITIAL_FACILITIES,
  INITIAL_ACHIEVEMENTS,
  INITIAL_SCHOOL,
} from "@/lib/data/mock-school-data";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

type ReportType = "ACADEMIC" | "FACILITY" | "ACHIEVEMENT" | "EXECUTIVE";

export default function ReportsPage() {
  const [reportType, setReportType] = useState<ReportType>("EXECUTIVE");
  const [academicYear, setAcademicYear] = useState("2024/2025 Ganjil");
  const [exportSuccess, setExportSuccess] = useState("");

  const reportSummaries: Record<ReportType, { title: string; summary: string; rowsCount: number }> = {
    EXECUTIVE: {
      title: "Ringkasan Eksekutif Kondisi Sekolah",
      summary:
        "Secara keseluruhan, SMA Negeri 1 Prestasi Nusantara mencatatkan rata-rata nilai akademik 81.5 poin (di atas KKM 75.0) dengan tingkat kelayakan sarana prasarana 94.2%. Diperlukan perhatian prioritas pada 2 unit sarpras dengan laporan urgensi tinggi serta pendampingan matematika kelas XI-MIPA-2.",
      rowsCount: INITIAL_CLASSES.length,
    },
    ACADEMIC: {
      title: "Laporan Kinerja Nilai Akademik Siswa",
      summary:
        "Rekapitulasi nilai asesmen semester Ganjil menunjukkan capaian tertinggi pada mata pelajaran Fisika Peminatan (96.0) dan Kimia Peminatan (94.0). Tingkat ketuntasan KKM mencapai 85.7% dari sampel penilaian tercatat.",
      rowsCount: INITIAL_ACADEMIC_RECORDS.length,
    },
    FACILITY: {
      title: "Laporan Kondisi Aset & Sarana Prasarana",
      summary:
        "Dari 9 unit fasilitas inti yang diaudit, 6 unit dalam kondisi Baik, 2 unit Rusak Ringan (Lab Komputer B & Ruang XI-MIPA-2), dan 1 unit Rusak Berat (Toilet Gedung B).",
      rowsCount: INITIAL_FACILITIES.length,
    },
    ACHIEVEMENT: {
      title: "Laporan Prestasi Peserta Didik",
      summary:
        "Siswa berhasil meraih 4 penghargaan bergengsi pada semester ini, mencakup Medali Emas OSN Fisika Provinsi, Juara 2 Olimpiade Kimia Nasional, Juara 1 O2SN Basket, dan Perak FLS2N.",
      rowsCount: INITIAL_ACHIEVEMENTS.length,
    },
  };

  const activeSummary = reportSummaries[reportType];

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();
    let sheetData: Record<string, unknown>[] = [];

    if (reportType === "EXECUTIVE") {
      sheetData = INITIAL_CLASSES.map((c) => ({
        Kelas: c.name,
        Tingkat: c.gradeLevel,
        Jurusan: c.major,
        Wali_Kelas: c.homeroomTeacher,
        Jumlah_Siswa: c.studentCount,
        Rerata_Nilai: c.averageScore,
      }));
    } else if (reportType === "ACADEMIC") {
      sheetData = INITIAL_ACADEMIC_RECORDS.map((r) => ({
        Siswa: r.studentName,
        Kelas: r.className,
        Mata_Pelajaran: r.subjectName,
        Penilaian: r.assessmentType,
        Nilai: r.score,
        Predikat: r.letterGrade,
        Tanggal: r.assessedAt,
      }));
    } else if (reportType === "FACILITY") {
      sheetData = INITIAL_FACILITIES.map((f) => ({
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
    XLSX.writeFile(wb, `SchoolMind_${reportType}_${new Date().toISOString().split("T")[0]}.xlsx`);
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
    const splitSummary = doc.splitTextToSize(`Ringkasan AI: ${activeSummary.summary}`, 180);
    doc.text(splitSummary, 14, 33);

    const startY = 33 + splitSummary.length * 4.5 + 4;

    if (reportType === "EXECUTIVE") {
      autoTable(doc, {
        startY,
        head: [["Kelas", "Jurusan", "Wali Kelas", "Siswa", "Rerata Nilai"]],
        body: INITIAL_CLASSES.map((c) => [c.name, c.major, c.homeroomTeacher, c.studentCount, c.averageScore]),
      });
    } else if (reportType === "ACADEMIC") {
      autoTable(doc, {
        startY,
        head: [["Siswa", "Kelas", "Mata Pelajaran", "Jenis", "Nilai"]],
        body: INITIAL_ACADEMIC_RECORDS.map((r) => [r.studentName, r.className, r.subjectName, r.assessmentType, r.score]),
      });
    } else if (reportType === "FACILITY") {
      autoTable(doc, {
        startY,
        head: [["Kode", "Fasilitas", "Lokasi", "Kondisi", "Kapasitas"]],
        body: INITIAL_FACILITIES.map((f) => [f.code, f.name, f.location, f.conditionStatus, f.capacity]),
      });
    } else {
      autoTable(doc, {
        startY,
        head: [["Siswa", "Kelas", "Prestasi", "Tingkat", "Peringkat"]],
        body: INITIAL_ACHIEVEMENTS.map((a) => [a.studentName, a.className, a.title, a.level, a.rank]),
      });
    }

    doc.save(`SchoolMind_${reportType}_${new Date().toISOString().split("T")[0]}.pdf`);
    setExportSuccess(`Dokumen PDF resmi untuk ${activeSummary.title} berhasil dibuat.`);
    setTimeout(() => setExportSuccess(""), 4000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <FileCheck2 className="h-5 w-5 text-indigo-600" />
            Studio Generator Laporan Cerdas
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Susun laporan resmi sekolah berstandar eksekutif dalam format PDF & Excel dari data terverifikasi.
          </p>
        </div>
        <div className="flex items-center gap-2">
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
            <CardDescription>Setiap laporan menyertakan ringkasan eksekutif berbasis data aktual.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2">
            {(["EXECUTIVE", "ACADEMIC", "FACILITY", "ACHIEVEMENT"] as ReportType[]).map((type) => (
              <button
                key={type}
                onClick={() => setReportType(type)}
                className={`rounded-lg border p-3 text-left text-xs transition-all ${
                  reportType === type
                    ? "border-indigo-600 bg-indigo-50/70 text-indigo-900 font-semibold dark:bg-indigo-950/50 dark:text-indigo-200"
                    : "border-slate-200 hover:border-slate-300 text-slate-600 dark:border-slate-800 dark:text-slate-400"
                }`}
              >
                {type === "EXECUTIVE" && "Ringkasan Eksekutif"}
                {type === "ACADEMIC" && "Laporan Akademik"}
                {type === "FACILITY" && "Laporan Sarpras"}
                {type === "ACHIEVEMENT" && "Laporan Prestasi"}
              </button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Periode & Parameter</CardTitle>
            <CardDescription>Filter cakupan data institusi pada laporan.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2 text-xs">
              <Calendar className="h-4 w-4 text-slate-400" />
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="flex-1 h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <option value="2024/2025 Ganjil">TA 2024/2025 · Semester Ganjil (Aktif)</option>
                <option value="2023/2024 Genap">TA 2023/2024 · Semester Genap</option>
              </select>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
              <span>Total Siswa Terdata: <strong>{INITIAL_STUDENTS.length}</strong></span>
              <span>Baris Lampiran: <strong>{activeSummary.rowsCount} entri</strong></span>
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
            AI Executive Summary
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 p-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            <strong className="text-indigo-700 dark:text-indigo-400 block mb-1">Ringkasan Eksekutif Terverifikasi:</strong>
            {activeSummary.summary}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
