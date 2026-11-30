"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  TrendingUp, Cpu, ShieldCheck, Layers, RefreshCw, AlertCircle, CheckCircle2, Info,
} from "lucide-react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartOptions,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ForecastResult } from "@/lib/ml/academic-forecasting";
import type { ClusteringResult } from "@/lib/ml/student-clustering";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

export default function PredictiveAnalyticsPage() {
  const [major, setMajor] = useState<"ALL" | "MIPA" | "IPS">("ALL");
  const [forecast, setForecast] = useState<ForecastResult | null>(null);
  const [clustering, setClustering] = useState<ClusteringResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadModels = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [fRes, cRes] = await Promise.all([
        fetch(`/api/v1/ml/forecast?major=${major}`),
        fetch(`/api/v1/ml/cluster`),
      ]);
      const fJson = await fRes.json();
      const cJson = await cRes.json();

      if (!fRes.ok || !fJson.success) {
        setError(fJson.error || "Gagal memuat model peramalan.");
      } else {
        setForecast(fJson.data.forecast);
      }

      if (cRes.ok && cJson.success) {
        setClustering(cJson.data);
      }
    } catch {
      setError("Gagal terhubung ke layanan Machine Learning.");
    } finally {
      setLoading(false);
    }
  }, [major]);

  useEffect(() => {
    loadModels();
  }, [loadModels]);

  const chartData = forecast
    ? {
        labels: [
          ...forecast.historical.map((h) => h.termLabel),
          ...forecast.predictions.map((p) => p.termLabel),
        ],
        datasets: [
          {
            label: "Historis Aktual",
            data: [
              ...forecast.historical.map((h) => h.averageScore),
              ...forecast.predictions.map(() => null),
            ],
            borderColor: "#4f46e5",
            backgroundColor: "rgba(79, 70, 229, 0.1)",
            borderWidth: 2.5,
            tension: 0.3,
            pointRadius: 4,
          },
          {
            label: "Proyeksi Model (OLS)",
            data: [
              ...forecast.historical.slice(0, -1).map(() => null),
              forecast.historical[forecast.historical.length - 1].averageScore,
              ...forecast.predictions.map((p) => p.predictedScore),
            ],
            borderColor: "#10b981",
            borderDash: [6, 4],
            borderWidth: 2.5,
            tension: 0.3,
            pointRadius: 5,
            pointBackgroundColor: "#10b981",
          },
          {
            label: "Batas Atas (CI 95%)",
            data: [
              ...forecast.historical.map(() => null),
              ...forecast.predictions.map((p) => p.upperBound95),
            ],
            borderColor: "rgba(16, 185, 129, 0.35)",
            borderDash: [2, 3],
            borderWidth: 1,
            pointRadius: 0,
            fill: false,
          },
          {
            label: "Batas Bawah (CI 95%)",
            data: [
              ...forecast.historical.map(() => null),
              ...forecast.predictions.map((p) => p.lowerBound95),
            ],
            borderColor: "rgba(16, 185, 129, 0.35)",
            backgroundColor: "rgba(16, 185, 129, 0.08)",
            borderDash: [2, 3],
            borderWidth: 1,
            pointRadius: 0,
            fill: "-1",
          },
        ],
      }
    : null;

  const chartOptions: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
        align: "end",
        labels: { boxWidth: 10, usePointStyle: true, font: { size: 11 } },
      },
      tooltip: {
        backgroundColor: "#0f172a",
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 11 } } },
      y: { min: 70, max: 95, ticks: { font: { size: 11 } } },
    },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-indigo-600" />
            Analitik Prediktif & Machine Learning
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Peramalan tren akademik berbasis regresi historis dan segmentasi agregat K-Means.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={major}
            onChange={(e) => setMajor(e.target.value as "ALL" | "MIPA" | "IPS")}
            className="h-8.5 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            <option value="ALL">Seluruh Jurusan</option>
            <option value="MIPA">Jurusan MIPA</option>
            <option value="IPS">Jurusan IPS</option>
          </select>
          <Button variant="outline" size="sm" onClick={loadModels} isLoading={loading} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            Evaluasi Ulang
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Forecast Chart + Evaluation Metrics */}
      {forecast && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Proyeksi Rata-rata Nilai Akademik (2 Semester Mendatang)</CardTitle>
                  <CardDescription>
                    Model: {forecast.algorithm} ({forecast.version})
                  </CardDescription>
                </div>
                <Badge variant="success">CI 95%</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-72 w-full">
                {chartData && <Line data={chartData} options={chartOptions} />}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-indigo-600" />
                Metrik Evaluasi Model
              </CardTitle>
              <CardDescription>
                Backtesting out-of-sample (Train: {forecast.evaluation.trainSize}, Test: {forecast.evaluation.testSize})
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3">
                  <div className="text-[11px] text-slate-500">MAE (Error Rerata)</div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white">{forecast.evaluation.mae}</div>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3">
                  <div className="text-[11px] text-slate-500">RMSE</div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white">{forecast.evaluation.rmse}</div>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3">
                  <div className="text-[11px] text-slate-500">MAPE</div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white">{forecast.evaluation.mape}%</div>
                </div>
                <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 p-3">
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400">Vs Baseline</div>
                  <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
                    +{forecast.evaluation.improvementOverBaselinePct}%
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Hasil Proyeksi
                </span>
                {forecast.predictions.map((p) => (
                  <div key={p.termLabel} className="flex items-center justify-between text-xs p-2 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/30">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{p.termLabel}</span>
                    <div className="text-right">
                      <span className="font-bold text-indigo-700 dark:text-indigo-300">{p.predictedScore}</span>
                      <span className="block text-[10px] text-slate-400">
                        [{p.lowerBound95} – {p.upperBound95}]
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Student Academic Segmentation (K-Means) */}
      {clustering && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-600" />
                Segmentasi Pola Akademik Agregat (K-Means)
              </h2>
              <p className="text-xs text-slate-500">
                {clustering.totalAnalyzed} profil siswa dianalisis · Silhouette Score:{" "}
                <strong className="text-indigo-600">{clustering.silhouetteScore}</strong>
              </p>
            </div>
            <Badge variant="indigo" className="gap-1 w-fit">
              <ShieldCheck className="h-3 w-3" />
              Privasi Terlindungi (Agregat)
            </Badge>
          </div>

          <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/30 p-3 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{clustering.ethicalNotice}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {clustering.clusters.map((cluster) => (
              <Card key={cluster.clusterId} className="border border-slate-200/80">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge variant={cluster.clusterId === 1 ? "success" : cluster.clusterId === 2 ? "indigo" : "warning"}>
                      {cluster.studentCount} Siswa
                    </Badge>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Cluster #{cluster.clusterId}
                    </span>
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">{cluster.label}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{cluster.description}</p>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Rerata Nilai</span>
                      <span className="font-bold text-slate-900 dark:text-white">{cluster.avgGpa}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Rerata Hadir</span>
                      <span className="font-bold text-slate-900 dark:text-white">{cluster.avgAttendancePct}%</span>
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-2.5 text-[11px] text-slate-700 dark:text-slate-300">
                    <strong className="text-indigo-600 dark:text-indigo-400">Rekomendasi Pedagogis: </strong>
                    {cluster.pedagogicalRecommendation}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Model Registry */}
      <Card>
        <CardHeader>
          <CardTitle>Registri Model Machine Learning</CardTitle>
          <CardDescription>Riwayat versi, algoritma, dan status model aktif yang berjalan di serverless runtime.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-slate-100 dark:border-slate-800 text-slate-500">
                <tr>
                  <th className="py-2 text-left font-semibold">Model Key</th>
                  <th className="py-2 text-left font-semibold">Versi</th>
                  <th className="py-2 text-left font-semibold">Algoritma</th>
                  <th className="py-2 text-left font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                <tr>
                  <td className="py-2.5 font-mono text-indigo-600">academic_trend_forecast</td>
                  <td className="py-2.5">v1.2.0</td>
                  <td className="py-2.5">Linear Regression (OLS) + Holdout Backtest</td>
                  <td className="py-2.5">
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Aktif
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 font-mono text-indigo-600">facility_anomaly_detector</td>
                  <td className="py-2.5">v1.0.4</td>
                  <td className="py-2.5">Categorical Z-Score & Severity-Weighted Outlier Detection</td>
                  <td className="py-2.5">
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Aktif
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 font-mono text-indigo-600">student_segmentation</td>
                  <td className="py-2.5">v1.1.0</td>
                  <td className="py-2.5">Min-Max Normalized K-Means Clustering (K=3)</td>
                  <td className="py-2.5">
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Aktif
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
