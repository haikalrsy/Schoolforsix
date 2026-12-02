"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  AlertTriangle, ShieldAlert, CheckCircle2, RefreshCw, Wrench, MapPin, Eye,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { FacilityAnomalyResult } from "@/lib/ml/facility-anomaly";

interface AnomalyResponseData {
  modelKey: string;
  version: string;
  algorithm: string;
  baselineMeanSeverity: number;
  baselineStdSeverity: number;
  anomalies: FacilityAnomalyResult[];
  generatedAt: string;
}

export default function AnomalyDetectionPage() {
  const [data, setData] = useState<AnomalyResponseData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnomalies = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/v1/ml/anomalies");
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Gagal memuat deteksi anomali.");
      } else {
        setData(json.data);
      }
    } catch {
      setError("Koneksi ke layanan deteksi anomali gagal.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnomalies();
  }, [loadAnomalies]);

  const anomalousCount = data?.anomalies.filter((a) => a.severityClassification === "ANOMALOUS").length || 0;
  const elevatedCount = data?.anomalies.filter((a) => a.severityClassification === "ELEVATED").length || 0;
  const normalCount = data?.anomalies.filter((a) => a.severityClassification === "NORMAL").length || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-800">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Pantau Masalah Ruang &amp; Fasilitas
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5 dark:text-zinc-400">
            Menemukan ruangan atau fasilitas yang paling sering dilaporkan rusak agar bisa segera diperbaiki.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadAnomalies} isLoading={loading} className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" />
          Periksa Ulang
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-rose-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Prioritas Tinggi (Segera Dicek)</span>
              <div className="text-2xl font-semibold text-rose-600 dark:text-rose-400">{anomalousCount}</div>
            </div>
            <ShieldAlert className="h-8 w-8 text-rose-500/80" />
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Mulai Sering Dilaporkan</span>
              <div className="text-2xl font-semibold text-amber-600 dark:text-amber-400">{elevatedCount}</div>
            </div>
            <AlertTriangle className="h-8 w-8 text-amber-500/80" />
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Kondisi Aman &amp; Normal</span>
              <div className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400">{normalCount}</div>
            </div>
            <CheckCircle2 className="h-8 w-8 text-emerald-500/80" />
          </CardContent>
        </Card>
      </div>

      {/* Anomaly List */}
      <div className="space-y-3">
        {data?.anomalies.map((item) => (
          <Card key={item.facilityCode} className="border border-zinc-200/80 dark:border-zinc-800">
            <CardContent className="p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                      item.severityClassification === "ANOMALOUS"
                        ? "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
                        : item.severityClassification === "ELEVATED"
                        ? "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
                        : "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
                    }`}
                  >
                    <Wrench className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-zinc-900 dark:text-white">{item.facilityName}</span>
                      <span className="text-[11px] font-mono text-zinc-400">{item.facilityCode}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <MapPin className="h-3 w-3" />
                      <span>{item.location}</span>
                      <span>·</span>
                      <span>{item.category}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      item.severityClassification === "ANOMALOUS"
                        ? "danger"
                        : item.severityClassification === "ELEVATED"
                        ? "warning"
                        : "success"
                    }
                  >
                    {item.severityClassification === "ANOMALOUS"
                      ? "Segera Dicek"
                      : item.severityClassification === "ELEVATED"
                      ? "Mulai Sering Rusak"
                      : "Aman"}
                  </Badge>
                  <Badge variant="outline" className="gap-1 text-[10px]">
                    <Eye className="h-3 w-3" />
                    Perlu Dicek Petugas
                  </Badge>
                </div>
              </div>

              {/* Detail Laporan Kerusakan Nyata (Wastafel rusak, AC bocor, dll.) */}
              {item.reports && item.reports.length > 0 ? (
                <div className="space-y-2 rounded-lg bg-zinc-50 dark:bg-zinc-800/50 p-3">
                  <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500">
                    <span>Daftar Keluhan / Kerusakan Dilaporkan ({item.reports.length})</span>
                    <span>Aktif: {item.openIncidentCount}</span>
                  </div>
                  <div className="space-y-2">
                    {item.reports.map((rep) => (
                      <div
                        key={rep.id}
                        className="rounded-md border border-zinc-200/80 dark:border-zinc-700/70 bg-white dark:bg-zinc-900 p-2.5 text-xs space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-zinc-900 dark:text-white">{rep.title}</span>
                          <div className="flex items-center gap-1.5">
                            <Badge
                              variant={
                                rep.urgency === "CRITICAL" || rep.urgency === "HIGH"
                                  ? "danger"
                                  : rep.urgency === "MEDIUM"
                                  ? "warning"
                                  : "secondary"
                              }
                              className="text-[10px]"
                            >
                              {rep.urgency === "CRITICAL"
                                ? "Darurat"
                                : rep.urgency === "HIGH"
                                ? "Penting"
                                : rep.urgency === "MEDIUM"
                                ? "Sedang"
                                : "Ringan"}
                            </Badge>
                            <Badge variant="outline" className="text-[10px]">
                              {rep.status === "PENDING"
                                ? "Menunggu"
                                : rep.status === "INVESTIGATING"
                                ? "Sedang Dicek"
                                : rep.status === "REPAIRED"
                                ? "Sudah Diperbaiki"
                                : "Ditolak"}
                            </Badge>
                          </div>
                        </div>
                        <p className="text-zinc-600 dark:text-zinc-300">{rep.description}</p>
                        <p className="text-[11px] text-zinc-400">Dilaporkan oleh: {rep.reporterName}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/50 p-3 text-xs text-zinc-500 dark:text-zinc-400">
                  Belum ada laporan kerusakan yang masuk untuk fasilitas ini.
                </div>
              )}

              <div className="text-xs text-zinc-600 dark:text-zinc-300 space-y-1">
                <p><strong>Ringkasan:</strong> {item.explanation}</p>
                <p className="text-indigo-700 dark:text-indigo-400">
                  <strong>Saran Perbaikan:</strong> {item.recommendedInspection}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
