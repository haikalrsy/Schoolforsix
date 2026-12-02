"use client";

import React, { useState, useEffect, useCallback } from "react";
import { History, Search, Shield, Clock, RefreshCw, AlertCircle, Database } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  resource: string;
  details: string;
  ip: string;
}

function actionVariant(action: string): "indigo" | "warning" | "success" | "danger" | "secondary" {
  switch (action) {
    case "AI_PROMPT":
    case "RAG_SEARCH":
      return "indigo";
    case "ML_RUN":
    case "EXPORT":
      return "warning";
    case "LOGIN":
      return "success";
    case "FACILITY_REPORT":
    case "FACILITY_UPDATE":
      return "danger";
    case "STUDENT_CRUD":
    case "ACADEMIC_CRUD":
    case "FACILITY_CRUD":
      return "indigo";
    default:
      return "secondary";
  }
}

function actionLabel(action: string): string {
  const map: Record<string, string> = {
    LOGIN: "Masuk Sistem",
    LOGOUT: "Keluar Sistem",
    AI_PROMPT: "Tanya Asisten",
    RAG_SEARCH: "Cari Dokumen",
    ML_RUN: "Hitung Perkiraan",
    EXPORT: "Unduh Data",
    FACILITY_REPORT: "Lapor Kerusakan",
    FACILITY_UPDATE: "Update Perbaikan",
    STUDENT_CRUD: "Kelola Siswa",
    ACADEMIC_CRUD: "Kelola Nilai",
    FACILITY_CRUD: "Kelola Fasilitas",
    TRYOUT_SUBMIT: "Selesai Tryout",
    UPLOAD_DOC: "Tambah Dokumen",
  };
  return map[action] ?? action;
}

function rolePretty(role: string) {
  const map: Record<string, string> = {
    SUPER_ADMIN: "Admin Utama",
    SCHOOL_PRINCIPAL: "Kepala Sekolah",
    ADMIN_STAFF: "Staf Tata Usaha",
    TEACHER: "Guru",
    STUDENT: "Siswa",
    PARENT: "Orang Tua",
  };
  return map[role] ?? role;
}

export default function AuditTrailPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("");

  const loadAudit = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (actionFilter) params.set("action", actionFilter);
      const res = await fetch(`/api/v1/settings/audit?${params.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Gagal memuat log audit.");
      } else {
        setEntries(json.data ?? []);
      }
    } catch {
      setError("Koneksi ke layanan audit gagal. Pastikan sesi Anda aktif.");
    } finally {
      setLoading(false);
    }
  }, [search, actionFilter]);

  useEffect(() => {
    loadAudit();
  }, [loadAudit]);

  const filtered = entries.filter((e) => {
    const q = search.toLowerCase();
    const matchQ =
      !q ||
      e.actor.toLowerCase().includes(q) ||
      e.resource.toLowerCase().includes(q) ||
      e.details.toLowerCase().includes(q) ||
      e.role.toLowerCase().includes(q);
    const matchA = !actionFilter || e.action === actionFilter;
    return matchQ && matchA;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-800">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
            Catatan Aktivitas Sistem
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5 dark:text-zinc-400">
            Riwayat lengkap siapa saja yang masuk, mengubah data siswa/nilai/fasilitas, atau bertanya ke asisten.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="success" className="gap-1">
            <Shield className="h-3 w-3" />
            Pencatatan Aktif
          </Badge>
          <Button variant="outline" size="sm" onClick={loadAudit} isLoading={loading} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            Muat Ulang
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
          <Input
            placeholder="Cari aktor, sumber daya, atau detail..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-8.5 text-xs"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="h-8.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
        >
          <option value="">Semua Aktivitas</option>
          <option value="LOGIN">Masuk Sistem</option>
          <option value="LOGOUT">Keluar Sistem</option>
          <option value="STUDENT_CRUD">Kelola Siswa</option>
          <option value="ACADEMIC_CRUD">Kelola Nilai</option>
          <option value="FACILITY_CRUD">Kelola Fasilitas</option>
          <option value="TRYOUT_SUBMIT">Selesai Tryout</option>
          <option value="FACILITY_REPORT">Lapor Kerusakan</option>
          <option value="FACILITY_UPDATE">Update Perbaikan</option>
          <option value="AI_PROMPT">Tanya Asisten</option>
          <option value="RAG_SEARCH">Cari Dokumen</option>
          <option value="ML_RUN">Hitung Perkiraan</option>
          <option value="UPLOAD_DOC">Tambah Dokumen</option>
          <option value="EXPORT">Unduh Data</option>
        </select>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 flex items-center gap-2 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Summary bar */}
      {!loading && !error && (
        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <Database className="h-3.5 w-3.5" />
          <span>Menampilkan <strong className="text-zinc-800 dark:text-zinc-200">{filtered.length}</strong> dari <strong className="text-zinc-800 dark:text-zinc-200">{entries.length}</strong> catatan aktivitas</span>
        </div>
      )}

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60">
              <tr>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide whitespace-nowrap">Waktu</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Pengguna</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Aktivitas</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Bagian</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Keterangan</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Alamat IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    {[...Array(6)].map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-3 rounded bg-zinc-100 dark:bg-zinc-800 animate-pulse" style={{ width: `${60 + (j * 17) % 40}%` }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-zinc-400">
                    <div className="flex flex-col items-center gap-2">
                      <History className="h-8 w-8 text-zinc-300 dark:text-zinc-700" />
                      <span>Belum ada entri audit yang cocok dengan filter.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40 transition-colors"
                  >
                    <td className="px-4 py-2.5 text-zinc-500 whitespace-nowrap dark:text-zinc-400">
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Clock className="h-3 w-3 shrink-0" />
                        {entry.timestamp}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-zinc-900 dark:text-zinc-100 leading-tight">{entry.actor}</div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">{rolePretty(entry.role)}</div>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant={actionVariant(entry.action)} className="text-[10px]">
                        {actionLabel(entry.action)}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-zinc-600 dark:text-zinc-400 max-w-[180px] truncate" title={entry.resource}>
                      {entry.resource}
                    </td>
                    <td className="px-4 py-2.5 text-zinc-600 dark:text-zinc-300 max-w-[260px]">
                      {entry.details}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-zinc-400 whitespace-nowrap">{entry.ip}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
