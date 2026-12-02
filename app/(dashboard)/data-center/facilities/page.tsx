"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Search, Download, ChevronLeft, ChevronRight, Wrench, AlertTriangle,
  CheckCircle2, AlertOctagon, Clock, PlusCircle, X, Send, Pencil, Trash2, Check, Building2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FacilityItem, FacilityReportItem } from "@/lib/data/mock-school-data";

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

function urgencyVariant(urgency: FacilityReportItem["urgency"]): "danger" | "warning" | "indigo" | "secondary" {
  if (urgency === "CRITICAL" || urgency === "HIGH") return "danger";
  if (urgency === "MEDIUM") return "warning";
  return "secondary";
}

function statusVariant(status: FacilityReportItem["status"]): "success" | "warning" | "indigo" | "secondary" {
  if (status === "REPAIRED") return "success";
  if (status === "INVESTIGATING") return "indigo";
  if (status === "PENDING") return "warning";
  return "secondary";
}

export default function FacilitiesPage() {
  const [facilities, setFacilities] = useState<FacilityWithReports[]>([]);
  const [reports, setReports] = useState<FacilityReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [conditionFilter, setConditionFilter] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const perPage = 10;

  // Damage report modal state
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedFacilityCode, setSelectedFacilityCode] = useState("");
  const [reportTitle, setReportTitle] = useState("");
  const [reportDesc, setReportDesc] = useState("");
  const [reportUrgency, setReportUrgency] = useState<"LOW" | "MEDIUM" | "HIGH" | "CRITICAL">("MEDIUM");

  // Facility CRUD modal state
  const [facilityModalMode, setFacilityModalMode] = useState<"create" | "edit" | null>(null);
  const [editingFacilityId, setEditingFacilityId] = useState<string | null>(null);
  const [facCode, setFacCode] = useState("");
  const [facName, setFacName] = useState("");
  const [facCategory, setFacCategory] = useState<FacilityItem["category"]>("CLASSROOM");
  const [facLocation, setFacLocation] = useState("");
  const [facCondition, setFacCondition] = useState<FacilityItem["conditionStatus"]>("GOOD");
  const [facCapacity, setFacCapacity] = useState("36");

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [canDelete, setCanDelete] = useState(false);

  useEffect(() => {
    fetch("/api/v1/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const role = json?.data?.user?.role;
        if (["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "ADMIN_STAFF"].includes(role)) {
          setCanManage(true);
        }
        if (["SUPER_ADMIN", "ADMIN_STAFF"].includes(role)) {
          setCanDelete(true);
        }
      })
      .catch(() => {});
  }, []);

  const fetchFacilities = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), perPage: String(perPage) });
      if (search) params.set("search", search);
      if (categoryFilter) params.set("category", categoryFilter);
      if (conditionFilter) params.set("conditionStatus", conditionFilter);
      const [facRes, repRes] = await Promise.all([
        fetch(`/api/v1/facilities?${params}`),
        fetch(`/api/v1/facility-reports?perPage=10`),
      ]);
      const facJson = await facRes.json();
      if (facJson.success) {
        setFacilities(facJson.data);
        setMeta({ total: facJson.meta.total, totalPages: facJson.meta.totalPages });
        if (!selectedFacilityCode && facJson.data.length > 0) {
          setSelectedFacilityCode(facJson.data[0].code);
        }
      }
      if (repRes.ok) {
        const repJson = await repRes.json();
        if (repJson.success) setReports(repJson.data || []);
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter, conditionFilter, selectedFacilityCode]);

  useEffect(() => {
    const timer = setTimeout(fetchFacilities, 250);
    return () => clearTimeout(timer);
  }, [fetchFacilities]);

  const openCreateFacility = () => {
    setFacilityModalMode("create");
    setEditingFacilityId(null);
    setFacCode("");
    setFacName("");
    setFacCategory("CLASSROOM");
    setFacLocation("");
    setFacCondition("GOOD");
    setFacCapacity("36");
  };

  const openEditFacility = (f: FacilityItem) => {
    setFacilityModalMode("edit");
    setEditingFacilityId(f.id);
    setFacCode(f.code);
    setFacName(f.name);
    setFacCategory(f.category);
    setFacLocation(f.location);
    setFacCondition(f.conditionStatus);
    setFacCapacity(String(f.capacity));
  };

  const handleSaveFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const isCreate = facilityModalMode === "create";
      const res = await fetch("/api/v1/facilities", {
        method: isCreate ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isCreate
            ? {
                code: facCode,
                name: facName,
                category: facCategory,
                location: facLocation,
                conditionStatus: facCondition,
                capacity: Number(facCapacity),
              }
            : {
                id: editingFacilityId,
                name: facName,
                location: facLocation,
                conditionStatus: facCondition,
                capacity: Number(facCapacity),
              }
        ),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: "err", text: json.error || "Gagal menyimpan data fasilitas." });
      } else {
        setFeedback({ type: "ok", text: json.message });
        setFacilityModalMode(null);
        fetchFacilities();
      }
    } catch {
      setFeedback({ type: "err", text: "Terjadi kesalahan jaringan." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteFacility = async (f: FacilityItem) => {
    if (!confirm(`Hapus unit fasilitas "${f.name}" (${f.code})?`)) return;
    try {
      const res = await fetch(`/api/v1/facilities?id=${encodeURIComponent(f.id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: "err", text: json.error || "Gagal menghapus fasilitas." });
      } else {
        setFeedback({ type: "ok", text: json.message });
        fetchFacilities();
      }
    } catch {
      setFeedback({ type: "err", text: "Koneksi gagal saat menghapus fasilitas." });
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const chosen = facilities.find((f) => f.code === selectedFacilityCode);
    try {
      const res = await fetch("/api/v1/facility-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          facilityCode: selectedFacilityCode,
          facilityName: chosen?.name || selectedFacilityCode,
          title: reportTitle,
          description: reportDesc,
          urgency: reportUrgency,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: "err", text: json.error || "Gagal mengirim laporan kerusakan." });
      } else {
        setFeedback({ type: "ok", text: json.message || "Laporan kerusakan berhasil dikirim." });
        setReportTitle("");
        setReportDesc("");
        setShowReportModal(false);
        fetchFacilities();
      }
    } catch {
      setFeedback({ type: "err", text: "Terjadi kesalahan jaringan." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: string, nextStatus: FacilityReportItem["status"]) => {
    try {
      const res = await fetch("/api/v1/facility-reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedback({ type: "ok", text: json.message });
        fetchFacilities();
      } else {
        setFeedback({ type: "err", text: json.error || "Gagal memperbarui status." });
      }
    } catch {
      setFeedback({ type: "err", text: "Koneksi gagal saat memperbarui status." });
    }
  };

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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-800">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Inventaris Sarana &amp; Prasarana Sekolah
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">{meta.total} unit terdaftar dalam sistem</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5">
            <Download className="h-3.5 w-3.5" /> Ekspor CSV
          </Button>
          {canManage && (
            <Button variant="outline" size="sm" onClick={openCreateFacility} className="gap-1.5">
              <Building2 className="h-3.5 w-3.5" /> Tambah Fasilitas
            </Button>
          )}
          <Button size="sm" onClick={() => setShowReportModal(true)} className="gap-1.5">
            <PlusCircle className="h-3.5 w-3.5" /> Laporkan Kerusakan
          </Button>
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

      {/* Facility CRUD Modal */}
      {facilityModalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-800 dark:bg-[#111113] space-y-4 animate-scale-in">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                {facilityModalMode === "create" ? "Tambah Unit Fasilitas Baru" : `Ubah Fasilitas · ${facCode}`}
              </h2>
              <button
                type="button"
                onClick={() => setFacilityModalMode(null)}
                className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFacility} className="space-y-3">
              {facilityModalMode === "create" && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Kode Unit</label>
                    <Input
                      value={facCode}
                      onChange={(e) => setFacCode(e.target.value)}
                      placeholder="LAB-BIO-1"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Kategori</label>
                    <select
                      value={facCategory}
                      onChange={(e) => setFacCategory(e.target.value as FacilityItem["category"])}
                      className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <option value="CLASSROOM">Ruang Kelas</option>
                      <option value="LAB">Laboratorium</option>
                      <option value="LIBRARY">Perpustakaan</option>
                      <option value="SPORTS">Olahraga</option>
                      <option value="TOILET">Toilet</option>
                      <option value="CANTEEN">Kantin</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Nama Fasilitas</label>
                <Input
                  value={facName}
                  onChange={(e) => setFacName(e.target.value)}
                  placeholder="Contoh: Studio Praktik DKV & Fotografi"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Lokasi</label>
                <Input
                  value={facLocation}
                  onChange={(e) => setFacLocation(e.target.value)}
                  placeholder="Gedung C Lt. 1"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Kondisi</label>
                  <select
                    value={facCondition}
                    onChange={(e) => setFacCondition(e.target.value as FacilityItem["conditionStatus"])}
                    className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <option value="GOOD">Kondisi Baik</option>
                    <option value="MINOR_DAMAGE">Rusak Ringan</option>
                    <option value="HEAVY_DAMAGE">Rusak Berat</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Kapasitas</label>
                  <Input
                    type="number"
                    min="1"
                    max="2000"
                    value={facCapacity}
                    onChange={(e) => setFacCapacity(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setFacilityModalMode(null)}>
                  Batal
                </Button>
                <Button type="submit" size="sm" isLoading={submitting} className="gap-1.5">
                  <Check className="h-3.5 w-3.5" />
                  {facilityModalMode === "create" ? "Simpan Fasilitas" : "Perbarui"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Damage Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-800 dark:bg-[#111113] space-y-4 animate-scale-in">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <div>
                <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  Laporkan Kerusakan Fasilitas
                </h2>
                <p className="text-[11px] text-zinc-500">
                  Laporan akan langsung masuk ke antrean sarpras &amp; deteksi anomali.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReport} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Unit Fasilitas</label>
                <select
                  value={selectedFacilityCode}
                  onChange={(e) => setSelectedFacilityCode(e.target.value)}
                  className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  required
                >
                  {facilities.map((f) => (
                    <option key={f.code} value={f.code}>
                      [{f.code}] {f.name} ({f.location})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Judul Laporan</label>
                <Input
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder="Contoh: AC Lab Komputer B tidak dingin"
                  minLength={5}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Tingkat Urgensi</label>
                <select
                  value={reportUrgency}
                  onChange={(e) => setReportUrgency(e.target.value as "LOW" | "MEDIUM" | "HIGH" | "CRITICAL")}
                  className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <option value="LOW">LOW — Gangguan ringan</option>
                  <option value="MEDIUM">MEDIUM — Perlu perbaikan terjadwal</option>
                  <option value="HIGH">HIGH — Mengganggu KBM</option>
                  <option value="CRITICAL">CRITICAL — Bahaya / mendesak</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Deskripsi Kerusakan (minimal 20 karakter)
                </label>
                <textarea
                  rows={3}
                  value={reportDesc}
                  onChange={(e) => setReportDesc(e.target.value)}
                  minLength={20}
                  required
                  placeholder="Jelaskan kondisi kerusakan, gejala, dan dampaknya terhadap kegiatan belajar..."
                  className="w-full rounded-lg border border-zinc-200 bg-white p-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowReportModal(false)}>
                  Batal
                </Button>
                <Button type="submit" size="sm" isLoading={submitting} className="gap-1.5">
                  <Send className="h-3.5 w-3.5" /> Kirim Laporan
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Condition Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Kondisi Baik", value: totalGood, icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50" },
          { label: "Rusak Ringan", value: totalMinor, icon: AlertTriangle, color: "text-amber-600 bg-amber-50 dark:bg-amber-950/50" },
          { label: "Rusak Berat", value: totalHeavy, icon: AlertOctagon, color: "text-rose-600 bg-rose-50 dark:bg-rose-950/50" },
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
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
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
          className="h-8.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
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
          className="h-8.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
        >
          <option value="">Semua Kondisi</option>
          <option value="GOOD">Kondisi Baik</option>
          <option value="MINOR_DAMAGE">Rusak Ringan</option>
          <option value="HEAVY_DAMAGE">Rusak Berat</option>
        </select>
      </div>

      {/* Facilities Table */}
      <Card className="shadow-xs border border-zinc-200/70 dark:border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60">
              <tr>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Kode</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Nama Fasilitas</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Kategori</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Lokasi</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Kondisi</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Kapasitas</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Laporan Terbuka</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Inspeksi Terakhir</th>
                {canManage && (
                  <th className="px-4 py-2.5 text-right text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {[...Array(canManage ? 9 : 8)].map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-3 rounded bg-zinc-100 dark:bg-zinc-800 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : facilities.length === 0 ? (
                <tr>
                  <td colSpan={canManage ? 9 : 8} className="px-4 py-10 text-center">
                    <Wrench className="h-8 w-8 mx-auto mb-2 opacity-30 text-zinc-400" />
                    <span className="text-xs text-zinc-400">Tidak ada data fasilitas ditemukan.</span>
                  </td>
                </tr>
              ) : (
                facilities.map((fac) => (
                  <tr key={fac.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-zinc-500">{fac.code}</td>
                    <td className="px-4 py-2.5 font-medium text-zinc-900 dark:text-zinc-100">{fac.name}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant="secondary">{fac.category}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-zinc-600 dark:text-zinc-400">{fac.location}</td>
                    <td className="px-4 py-2.5">
                      <ConditionBadge status={fac.conditionStatus} />
                    </td>
                    <td className="px-4 py-2.5 text-center text-zinc-600">{fac.capacity ?? "—"}</td>
                    <td className="px-4 py-2.5">
                      {(fac.openReportCount || 0) > 0 ? (
                        <Badge variant="danger" className="gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {fac.openReportCount} Laporan
                        </Badge>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1 text-zinc-500">
                        <Clock className="h-3 w-3" />
                        <span>{fac.lastInspectedAt}</span>
                      </div>
                    </td>
                    {canManage && (
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            title="Ubah Kondisi / Data Fasilitas"
                            onClick={() => openEditFacility(fac)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-rose-500 hover:text-rose-600"
                              title="Hapus Fasilitas"
                              onClick={() => handleDeleteFacility(fac)}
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
          <span className="text-xs text-zinc-500">Menampilkan {facilities.length} dari {meta.total} fasilitas</span>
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

      {/* Active Facility Damage Reports */}
      <Card className="border border-zinc-200/70 dark:border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Antrean Laporan Kerusakan Sarpras ({reports.length})</CardTitle>
          <CardDescription>
            Terkoneksi langsung ke runtime store, deteksi anomali Z-Score, dan Asisten AI.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {reports.length === 0 ? (
            <p className="text-xs text-zinc-400 py-4 text-center">Belum ada laporan kerusakan tercatat.</p>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/60 dark:bg-zinc-900/40 p-3 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">{rep.title}</span>
                    <Badge variant={urgencyVariant(rep.urgency)}>{rep.urgency}</Badge>
                    <Badge variant={statusVariant(rep.status)}>{rep.status}</Badge>
                  </div>
                  <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">{rep.description}</p>
                  <div className="text-[11px] text-zinc-400">
                    {rep.facilityName} ({rep.facilityCode}) · Pelapor: {rep.reporterName}
                  </div>
                </div>
                {canManage && (
                  <div className="shrink-0">
                    <select
                      value={rep.status}
                      onChange={(e) => handleUpdateStatus(rep.id, e.target.value as FacilityReportItem["status"])}
                      className="h-8 rounded-md border border-zinc-200 bg-white px-2 text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 cursor-pointer"
                      aria-label={`Ubah status ${rep.title}`}
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="INVESTIGATING">INVESTIGATING</option>
                      <option value="REPAIRED">REPAIRED</option>
                      <option value="REJECTED">REJECTED</option>
                    </select>
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
