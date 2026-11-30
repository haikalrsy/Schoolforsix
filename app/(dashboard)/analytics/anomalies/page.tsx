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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Deteksi Anomali Pola Insiden Fasilitas
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Analisis statistik Z-Score & pembobotan urgensi untuk mendeteksi lonjakan gangguan sarana prasarana.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadAnomalies} isLoading={loading} className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" />
          Pindai Ulang
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-rose-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500">Anomali Tinggi (Perlu Inspeksi)</span>
              <div className="text-2xl font-bold text-rose-600">{anomalousCount}</div>
            </div>
            <ShieldAlert className="h-8 w-8 text-rose-500/80" />
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500">Pola Meningkat (Elevated)</span>
              <div className="text-2xl font-bold text-amber-600">{elevatedCount}</div>
            </div>
            <AlertTriangle className="h-8 w-8 text-amber-500/80" />
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500">Dalam Batas Normal</span>
              <div className="text-2xl font-bold text-emerald-600">{normalCount}</div>
            </div>
            <CheckCircle2 className="h-8 w-8 text-emerald-500/80" />
          </CardContent>
        </Card>
      </div>

      {/* Anomaly List */}
      <div className="space-y-3">
        {data?.anomalies.map((item) => (
          <Card key={item.facilityCode} className="border border-slate-200/80">
            <CardContent className="p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                      item.severityClassification === "ANOMALOUS"
                        ? "bg-rose-50 text-rose-600"
                        : item.severityClassification === "ELEVATED"
                        ? "bg-amber-50 text-amber-600"
                        : "bg-emerald-50 text-emerald-600"
                    }`}
                  >
                    <Wrench className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">{item.facilityName}</span>
                      <span className="text-[11px] font-mono text-slate-400">{item.facilityCode}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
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
                    {item.severityClassification}
                  </Badge>
                  <Badge variant="outline" className="gap-1 text-[10px]">
                    <Eye className="h-3 w-3" />
                    Perlu Verifikasi Manusia
                  </Badge>
                </div>
              </div>

              {/* Score bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center text-xs bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3">
                <div>
                  <span className="text-slate-400 block text-[10px]">Skor Anomali</span>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="h-2 flex-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          item.anomalyScore >= 0.75
                            ? "bg-rose-500"
                            : item.anomalyScore >= 0.55
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                        }`}
                        style={{ width: `${Math.round(item.anomalyScore * 100)}%` }}
                      />
                    </div>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{item.anomalyScore}</span>
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Z-Score Statistik</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{item.zScore} σ</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Insiden Aktif</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{item.incidentCount} Laporan</span>
                </div>
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <p><strong>Analisis Pola:</strong> {item.explanation}</p>
                <p className="text-indigo-700 dark:text-indigo-400">
                  <strong>Rekomendasi Inspeksi:</strong> {item.recommendedInspection}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
