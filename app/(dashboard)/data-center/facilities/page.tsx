"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Search, Download, ChevronLeft, ChevronRight, Wrench, AlertTriangle,
  CheckCircle2, AlertOctagon, Clock, PlusCircle, ChevronDown,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FacilityItem } from "@/lib/data/mock-school-data";

type FacilityWithReports = FacilityItem & { openReportCount?: number };

function ConditionBadge({ status }: { status: string }) {
  if (status === "GOOD") return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
      <CheckCircle2 className="h-3.5 w-3.5" /> Kondisi Baik
    </span>
  );
  if (status === "MINOR_DAMAGE") return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
      <AlertTriangle className="h-3.5 w-3.5" /> Rusak Ringan
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-400">
      <AlertOctagon className="h-3.5 w-3.5" /> Rusak Berat
    </span>
  );
}

export default function FacilitiesPage() {
  const [facilities, setFacilities] = useState<FacilityWithReports[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [conditionFilter, setConditionFilter] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const perPage = 10;

  const fetchFacilities = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), perPage: String(perPage) });
      if (search) params.set("search", search);
      if (categoryFilter) params.set("category", categoryFilter);
      if (conditionFilter) params.set("conditionStatus", conditionFilter);
      const res = await fetch(`/api/v1/facilities?${params}`);
      const json = await res.json();
      if (json.success) {
        setFacilities(json.data);
        setMeta({ total: json.meta.total, totalPages: json.meta.totalPages });
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter, conditionFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchFacilities, 300);
    return () => clearTimeout(timer);
  }, [fetchFacilities]);

  const exportCSV = () => {
    const headers = ["Kode", "Nama Fasilitas", "Kategori", "Lokasi", "Kondisi", "Kapasitas", "Laporan Terbuka"];
    const rows = facilities.map((f) => [f.code, f.name, f.category, f.location, f.conditionStatus, f.capacity, f.openReportCount || 0]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `schoolmind-facilities-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalGood = facilities.filter((f) => f.conditionStatus === "GOOD").length;
  const totalMinor = facilities.filter((f) => f.conditionStatus === "MINOR_DAMAGE").length;
  const totalHeavy = facilities.filter((f) => f.conditionStatus === "HEAVY_DAMAGE").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Wrench className="h-5 w-5 text-indigo-600" />
            Inventaris Sarana & Prasarana Sekolah
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">{meta.total} unit terdaftar dalam sistem</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5">
            <Download className="h-3.5 w-3.5" /> Ekspor CSV
          </Button>
          <Button size="sm" className="gap-1.5">
            <PlusCircle className="h-3.5 w-3.5" /> Laporkan Kerusakan
          </Button>
        </div>
      </div>

      {/* Condition Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Kondisi Baik", value: totalGood, icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50" },
          { label: "Rusak Ringan", value: totalMinor, icon: AlertTriangle, color: "text-amber-600 bg-amber-50 dark:bg-amber-950/50" },
          { label: "Rusak Berat", value: totalHeavy, icon: AlertOctagon, color: "text-rose-600 bg-rose-50 dark:bg-rose-950/50" },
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
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <Input
            type="text"
            placeholder="Cari kode, nama, atau lokasi fasilitas..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9 h-8.5 text-xs"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          className="h-8.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
        >
          <option value="">Semua Kategori</option>
          <option value="CLASSROOM">Ruang Kelas</option>
          <option value="LAB">Laboratorium</option>
          <option value="LIBRARY">Perpustakaan</option>
          <option value="SPORTS">Olah Raga</option>
          <option value="TOILET">Toilet</option>
          <option value="CANTEEN">Kantin</option>
        </select>
        <select
          value={conditionFilter}
          onChange={(e) => { setConditionFilter(e.target.value); setPage(1); }}
          className="h-8.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
        >
          <option value="">Semua Kondisi</option>
          <option value="GOOD">Kondisi Baik</option>
          <option value="MINOR_DAMAGE">Rusak Ringan</option>
          <option value="HEAVY_DAMAGE">Rusak Berat</option>
        </select>
      </div>

      {/* Table */}
      <Card className="shadow-xs border border-slate-200/70 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Kode</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Nama Fasilitas</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Kategori</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Lokasi</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Kondisi</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Kapasitas</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Laporan Terbuka</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Inspeksi Terakhir</th>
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
              ) : facilities.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center">
                    <Wrench className="h-8 w-8 mx-auto mb-2 opacity-30 text-slate-400" />
                    <span className="text-xs text-slate-400">Tidak ada data fasilitas ditemukan.</span>
                  </td>
                </tr>
              ) : (
                facilities.map((fac) => (
                  <tr key={fac.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-slate-500">{fac.code}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">{fac.name}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant="secondary">{fac.category}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">{fac.location}</td>
                    <td className="px-4 py-2.5">
                      <ConditionBadge status={fac.conditionStatus} />
                    </td>
                    <td className="px-4 py-2.5 text-center text-slate-600">{fac.capacity ?? "—"}</td>
                    <td className="px-4 py-2.5">
                      {(fac.openReportCount || 0) > 0 ? (
                        <Badge variant="danger" className="gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {fac.openReportCount} Laporan
                        </Badge>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1 text-slate-500">
                        <Clock className="h-3 w-3" />
                        <span>{fac.lastInspectedAt}</span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 px-4 py-2.5">
          <span className="text-xs text-slate-500">Menampilkan {facilities.length} dari {meta.total} fasilitas</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="text-xs text-slate-700 dark:text-slate-300 px-2">{page} / {meta.totalPages}</span>
            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))} disabled={page === meta.totalPages}>
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
