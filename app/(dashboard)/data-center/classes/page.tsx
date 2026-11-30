"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Search, ChevronLeft, ChevronRight, Layers, BookOpen, Users, Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { INITIAL_CLASSES, INITIAL_SUBJECTS } from "@/lib/data/mock-school-data";

export default function ClassesPage() {
  const [search, setSearch] = useState("");
  const [gradeLevelFilter, setGradeLevelFilter] = useState("");

  const filteredClasses = INITIAL_CLASSES.filter((c) => {
    const q = search.toLowerCase();
    const matchSearch = !q || c.name.toLowerCase().includes(q) || c.homeroomTeacher.toLowerCase().includes(q);
    const matchGrade = !gradeLevelFilter || c.gradeLevel === parseInt(gradeLevelFilter);
    return matchSearch && matchGrade;
  });

  const filteredSubjects = INITIAL_SUBJECTS.filter((s) => {
    const q = search.toLowerCase();
    return !q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q) || s.teacherName.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="h-5 w-5 text-indigo-600" />
            Rombongan Belajar & Kurikulum Mata Pelajaran
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {INITIAL_CLASSES.length} kelas aktif · {INITIAL_SUBJECTS.length} mata pelajaran terdaftar · TA 2024/2025
          </p>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Rombel", value: INITIAL_CLASSES.length, icon: Layers, color: "text-indigo-600 bg-indigo-50" },
          { label: "Kelas X (Fase E)", value: INITIAL_CLASSES.filter((c) => c.gradeLevel === 10).length, icon: BookOpen, color: "text-blue-600 bg-blue-50" },
          { label: "Kelas XI (Fase F)", value: INITIAL_CLASSES.filter((c) => c.gradeLevel === 11).length, icon: BookOpen, color: "text-sky-600 bg-sky-50" },
          { label: "Kelas XII (Fase F)", value: INITIAL_CLASSES.filter((c) => c.gradeLevel === 12).length, icon: BookOpen, color: "text-violet-600 bg-violet-50" },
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
      <div className="flex gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <Input
            type="text"
            placeholder="Cari kelas atau guru wali kelas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-8.5 text-xs"
          />
        </div>
        <select
          value={gradeLevelFilter}
          onChange={(e) => setGradeLevelFilter(e.target.value)}
          className="h-8.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
        >
          <option value="">Semua Tingkat</option>
          <option value="10">Kelas X</option>
          <option value="11">Kelas XI</option>
          <option value="12">Kelas XII</option>
        </select>
      </div>

      {/* Classes Grid */}
      <div>
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
          <Layers className="h-4 w-4 text-indigo-500" />
          Rombongan Belajar ({filteredClasses.length} kelas)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {filteredClasses.map((cls) => (
            <Card key={cls.id} className="border border-slate-200/70 shadow-xs hover:border-indigo-300 hover:shadow-sm transition-all cursor-pointer">
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{cls.name}</h3>
                  <Badge variant={cls.major === "MIPA" ? "indigo" : "secondary"} className="text-[10px]">
                    {cls.major}
                  </Badge>
                </div>
                <div className="space-y-1 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Users className="h-3 w-3" />
                    <span>{cls.studentCount} siswa terdaftar</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <BookOpen className="h-3 w-3" />
                    <span>Wali: {cls.homeroomTeacher.split(",")[0]}</span>
                  </div>
                </div>
                <div className="pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">Rerata Nilai</span>
                  <span className={`text-sm font-bold ${cls.averageScore >= 80 ? "text-emerald-600" : "text-amber-600"}`}>
                    {cls.averageScore.toFixed(1)}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Subjects Table */}
      <div>
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-indigo-500" />
          Mata Pelajaran Kurikulum ({filteredSubjects.length} mapel)
        </h2>
        <Card className="shadow-xs border border-slate-200/70 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Kode</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Nama Mata Pelajaran</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Kategori</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-slate-600">KKM</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Guru Pengampu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredSubjects.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-slate-500">{sub.code}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">{sub.name}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant={sub.category === "SCIENCE" ? "indigo" : sub.category === "SOCIAL" ? "warning" : "secondary"}>
                        {sub.category}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{sub.passingGrade}</td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">{sub.teacherName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
