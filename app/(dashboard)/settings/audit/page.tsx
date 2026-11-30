"use client";

import React, { useState } from "react";
import { History, Search, Shield, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: "LOGIN" | "AI_PROMPT" | "EXPORT" | "ML_TRAIN" | "UPLOAD_DOC";
  resource: string;
  details: string;
  ip: string;
}

const AUDIT_ENTRIES: AuditEntry[] = [
  {
    id: "aud-1",
    timestamp: "2024-11-30 19:45:12 WIB",
    actor: "Dr. H. Bambang Soedirman, M.Pd.",
    role: "SCHOOL_PRINCIPAL",
    action: "AI_PROMPT",
    resource: "tool:get_academic_trend",
    details: "Menjalankan kueri tren nilai 5 semester via xAI Grok Assistant",
    ip: "103.24.18.92",
  },
  {
    id: "aud-2",
    timestamp: "2024-11-30 19:20:04 WIB",
    actor: "Rudi Hermawan, S.Kom.",
    role: "ADMIN_STAFF",
    action: "EXPORT",
    resource: "facilities_inventory.csv",
    details: "Ekspor data inventaris sarana prasarana (9 unit)",
    ip: "103.24.18.45",
  },
  {
    id: "aud-3",
    timestamp: "2024-11-30 18:10:33 WIB",
    actor: "Siti Rahmawati, S.Pd.",
    role: "TEACHER",
    action: "ML_TRAIN",
    resource: "model:academic_trend_forecast",
    details: "Evaluasi holdout backtest model regresi (MAE: 0.42)",
    ip: "182.1.44.12",
  },
  {
    id: "aud-4",
    timestamp: "2024-11-30 17:02:19 WIB",
    actor: "Ahmad Fauzi, S.Kom.",
    role: "SUPER_ADMIN",
    action: "UPLOAD_DOC",
    resource: "knowledge_documents:doc-4",
    details: "Mengindeks SOP Audit Anggaran Sarpras (ADMIN_ONLY)",
    ip: "103.24.18.10",
  },
  {
    id: "aud-5",
    timestamp: "2024-11-30 16:30:00 WIB",
    actor: "Dr. H. Bambang Soedirman, M.Pd.",
    role: "SCHOOL_PRINCIPAL",
    action: "LOGIN",
    resource: "auth_session",
    details: "Otentikasi sesi berhasil dengan cookie HttpOnly",
    ip: "103.24.18.92",
  },
];

export default function AuditTrailPage() {
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("");

  const filtered = AUDIT_ENTRIES.filter((e) => {
    const q = search.toLowerCase();
    const matchQ =
      !q ||
      e.actor.toLowerCase().includes(q) ||
      e.resource.toLowerCase().includes(q) ||
      e.details.toLowerCase().includes(q);
    const matchA = !actionFilter || e.action === actionFilter;
    return matchQ && matchA;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <History className="h-5 w-5 text-indigo-600" />
            Log Audit Keamanan & Aktivitas Sistem
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Catatan jejak audit tak terubah (*immutable*) untuk eksekusi AI, ekspor data, dan otentikasi.
          </p>
        </div>
        <Badge variant="success" className="gap-1 w-fit">
          <Shield className="h-3 w-3" />
          Audit Logging Aktif
        </Badge>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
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
          className="h-8.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <option value="">Semua Aksi</option>
          <option value="AI_PROMPT">AI_PROMPT</option>
          <option value="EXPORT">EXPORT</option>
          <option value="ML_TRAIN">ML_TRAIN</option>
          <option value="UPLOAD_DOC">UPLOAD_DOC</option>
          <option value="LOGIN">LOGIN</option>
        </select>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Waktu</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Aktor</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Aksi</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Sumber Daya</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Keterangan</th>
                <th className="px-4 py-2.5 text-left font-semibold text-slate-600">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                  <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {entry.timestamp}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-slate-900 dark:text-slate-100">{entry.actor}</div>
                    <div className="text-[10px] text-slate-400">{entry.role}</div>
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge variant={entry.action === "AI_PROMPT" ? "indigo" : entry.action === "EXPORT" ? "warning" : "secondary"}>
                      {entry.action}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-600 dark:text-slate-400">{entry.resource}</td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{entry.details}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">{entry.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
