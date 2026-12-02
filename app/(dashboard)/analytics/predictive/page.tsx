"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Cpu, ShieldCheck, Layers, RefreshCw, AlertCircle, CheckCircle2, Info,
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
import { NeuralBrainOrb } from "@/components/ai/neural-brain-orb";
import type { ForecastResult } from "@/lib/ml/academic-forecasting";
import type { ClusteringResult } from "@/lib/ml/student-clustering";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

export default function PredictiveAnalyticsPage() {
  const [major, setMajor] = useState<"ALL" | "BR" | "MP" | "AK" | "DKV" | "RPL">("ALL");
  const [forecast, setForecast] = useState<ForecastResult | null>(null);
  const [clustering, setClustering] = useState<ClusteringResult | null>(null);
  const [selectedClusterId, setSelectedClusterId] = useState<number>(3);
  const [clusterClassFilter, setClusterClassFilter] = useState<string>("");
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
            label: "Rata-rata Nilai Sebelumnya",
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
            label: "Perkiraan Nilai Berikutnya",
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
            label: "Perkiraan Tertinggi",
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
            label: "Perkiraan Terendah",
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
        backgroundColor: "#18181b",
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-800">
        <div className="flex items-start gap-3">
          <NeuralBrainOrb size="sm" thinking={loading} />
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Perkiraan Nilai &amp; Kelompok Belajar
            </h1>
            <p className="text-xs text-zinc-500 mt-0.5 dark:text-zinc-400">
              Melihat perkiraan nilai rata-rata semester depan dan pengelompokan capaian belajar siswa.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={major}
            onChange={(e) => setMajor(e.target.value as "ALL" | "BR" | "MP" | "AK" | "DKV" | "RPL")}
            className="h-8.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
          >
            <option value="ALL">Seluruh Jurusan</option>
            <option value="RPL">RPL (Rekayasa Perangkat Lunak)</option>
            <option value="DKV">DKV (Desain Komunikasi Visual)</option>
            <option value="AK">AK (Akuntansi)</option>
            <option value="MP">MP (Manajemen Perkantoran)</option>
            <option value="BR">BR (Bisnis Retail)</option>
          </select>
          <Button variant="outline" size="sm" onClick={loadModels} isLoading={loading} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            Evaluasi Ulang
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 flex items-center gap-2 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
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
                  <CardTitle>Perkiraan Rata-rata Nilai (2 Semester ke Depan)</CardTitle>
                  <CardDescription>
                    Dihitung otomatis dari tren nilai 5 semester terakhir
                  </CardDescription>
                </div>
                <Badge variant="success">Perkiraan Akurat</Badge>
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
                Tingkat Ketepatan Hitungan
              </CardTitle>
              <CardDescription>
                Sudah diuji menggunakan {forecast.evaluation.testSize} semester terakhir sebagai pembanding
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/60 p-3">
                  <div className="text-[11px] text-zinc-500">Rata-rata Selisih</div>
                  <div className="text-lg font-semibold text-zinc-900 dark:text-white">{forecast.evaluation.mae} poin</div>
                </div>
                <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/60 p-3">
                  <div className="text-[11px] text-zinc-500">Selisih Terbesar</div>
                  <div className="text-lg font-semibold text-zinc-900 dark:text-white">{forecast.evaluation.rmse} poin</div>
                </div>
                <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/60 p-3">
                  <div className="text-[11px] text-zinc-500">Tingkat Meleset</div>
                  <div className="text-lg font-semibold text-zinc-900 dark:text-white">{forecast.evaluation.mape}%</div>
                </div>
                <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 p-3">
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400">Lebih Akurat</div>
                  <div className="text-lg font-semibold text-emerald-700 dark:text-emerald-300">
                    +{forecast.evaluation.improvementOverBaselinePct}%
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  Perkiraan Nilai Mendatang
                </span>
                {forecast.predictions.map((p) => (
                  <div key={p.termLabel} className="flex items-center justify-between text-xs p-2 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/30">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">{p.termLabel}</span>
                    <div className="text-right">
                      <span className="font-semibold text-indigo-700 dark:text-indigo-300">{p.predictedScore}</span>
                      <span className="block text-[10px] text-zinc-400">
                        Kisaran {p.lowerBound95} – {p.upperBound95}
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
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-600" />
                Pengelompokan Capaian Belajar Siswa
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5 dark:text-zinc-400">
                {clustering.totalAnalyzed} siswa dikelompokkan otomatis berdasarkan nilai dan kehadiran
              </p>
            </div>
            <Badge variant="indigo" className="gap-1 w-fit">
              <ShieldCheck className="h-3 w-3" />
              Data Siswa Terlindungi
            </Badge>
          </div>

          <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/30 p-3 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{clustering.ethicalNotice}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {clustering.clusters.map((cluster) => (
              <Card
                key={cluster.clusterId}
                onClick={() => setSelectedClusterId(cluster.clusterId)}
                className={`cursor-pointer transition-all ${
                  selectedClusterId === cluster.clusterId
                    ? "border-indigo-500 ring-2 ring-indigo-500/20"
                    : "border border-zinc-200/80 dark:border-zinc-800 hover:border-indigo-300"
                }`}
              >
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge variant={cluster.clusterId === 1 ? "success" : cluster.clusterId === 2 ? "indigo" : "warning"}>
                      {cluster.studentCount} Siswa
                    </Badge>
                    <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                      {selectedClusterId === cluster.clusterId ? "Sedang Ditampilkan" : "Klik untuk lihat nama"}
                    </span>
                  </div>
                  <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">{cluster.label}</h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{cluster.description}</p>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
                    <div>
                      <span className="text-[10px] text-zinc-400 block">Rata-rata Nilai</span>
                      <span className="font-semibold text-zinc-900 dark:text-white">{cluster.avgGpa}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-400 block">Rata-rata Hadir</span>
                      <span className="font-semibold text-zinc-900 dark:text-white">{cluster.avgAttendancePct}%</span>
                    </div>
                  </div>
                  <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/60 p-2.5 text-[11px] text-zinc-700 dark:text-zinc-300">
                    <strong className="text-indigo-600 dark:text-indigo-400">Saran untuk Guru: </strong>
                    {cluster.pedagogicalRecommendation}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Daftar Nama Siswa per Kelompok agar Guru Tahu Siapa yang Harus Dibina */}
          {(() => {
            const activeCluster =
              clustering.clusters.find((c) => c.clusterId === selectedClusterId) ||
              clustering.clusters[clustering.clusters.length - 1];
            if (!activeCluster) return null;
            const classesInCluster = Array.from(new Set(activeCluster.students.map((s) => s.className))).sort();
            const filteredStudents = activeCluster.students.filter(
              (s) => !clusterClassFilter || s.className === clusterClassFilter
            );
            return (
              <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-sm">
                      Daftar Siswa — {activeCluster.label}
                    </CardTitle>
                    <CardDescription>
                      Menampilkan {filteredStudents.length} siswa (diurutkan dari nilai terendah agar guru mudah memprioritaskan bimbingan).
                    </CardDescription>
                  </div>
                  <select
                    value={clusterClassFilter}
                    onChange={(e) => setClusterClassFilter(e.target.value)}
                    className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                  >
                    <option value="">Semua Kelas ({activeCluster.students.length})</option>
                    {classesInCluster.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto max-h-72 overflow-y-auto">
                    <table className="w-full text-xs">
                      <thead className="border-b border-zinc-100 dark:border-zinc-800 sticky top-0 bg-white dark:bg-zinc-950">
                        <tr>
                          <th className="py-2 text-left text-[11px] font-medium text-zinc-500">Nama Siswa</th>
                          <th className="py-2 text-left text-[11px] font-medium text-zinc-500">Kelas</th>
                          <th className="py-2 text-left text-[11px] font-medium text-zinc-500">Rata-rata Nilai</th>
                          <th className="py-2 text-left text-[11px] font-medium text-zinc-500">Kehadiran</th>
                          <th className="py-2 text-left text-[11px] font-medium text-zinc-500">Status Bimbingan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                        {filteredStudents.slice(0, 40).map((stu) => (
                          <tr key={stu.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40">
                            <td className="py-2 font-medium text-zinc-900 dark:text-white">{stu.fullName}</td>
                            <td className="py-2">
                              <Badge variant="outline" className="text-[10px]">{stu.className}</Badge>
                            </td>
                            <td className="py-2 font-semibold text-zinc-800 dark:text-zinc-200">{stu.gpa}</td>
                            <td className="py-2 text-zinc-600 dark:text-zinc-400">{stu.attendancePct}%</td>
                            <td className="py-2">
                              <Badge variant={stu.gpa < 76 ? "danger" : stu.gpa < 82 ? "warning" : "success"} className="text-[10px]">
                                {stu.gpa < 76 ? "Prioritas Bimbingan" : stu.gpa < 82 ? "Perlu Penguatan" : "Sudah Baik"}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            );
          })()}
        </div>
      )}

      {/* Model Registry */}
      <Card>
        <CardHeader>
          <CardTitle>Daftar Fitur Hitung Otomatis</CardTitle>
          <CardDescription>Mesin hitung pintar yang aktif membantu guru dan pihak sekolah saat ini.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-zinc-100 dark:border-zinc-800">
                <tr>
                  <th className="py-2 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Nama Fitur</th>
                  <th className="py-2 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Versi</th>
                  <th className="py-2 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Cara Kerja</th>
                  <th className="py-2 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                <tr>
                  <td className="py-2.5 font-medium text-indigo-600 dark:text-indigo-400">Perkiraan Nilai Semester</td>
                  <td className="py-2.5 text-zinc-700 dark:text-zinc-300">v1.3.0</td>
                  <td className="py-2.5 text-zinc-600 dark:text-zinc-400">Membaca tren nilai semester lalu untuk memperkirakan nilai semester depan</td>
                  <td className="py-2.5">
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Aktif
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 font-medium text-indigo-600 dark:text-indigo-400">Pendeteksi Masalah Fasilitas</td>
                  <td className="py-2.5 text-zinc-700 dark:text-zinc-300">v1.1.0</td>
                  <td className="py-2.5 text-zinc-600 dark:text-zinc-400">Menandai ruangan atau alat praktik yang paling sering dilaporkan rusak</td>
                  <td className="py-2.5">
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Aktif
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 font-medium text-indigo-600 dark:text-indigo-400">Pengelompokan Belajar Siswa</td>
                  <td className="py-2.5 text-zinc-700 dark:text-zinc-300">v1.1.0</td>
                  <td className="py-2.5 text-zinc-600 dark:text-zinc-400">Mengelompokkan siswa berdasarkan nilai dan kehadiran untuk panduan guru</td>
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
