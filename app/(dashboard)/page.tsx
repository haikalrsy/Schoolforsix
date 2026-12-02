import React, { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import {
  INITIAL_ACHIEVEMENTS,
  INITIAL_CLASSES,
  INITIAL_TEACHERS,
} from "@/lib/data/mock-school-data";
import {
  getAcademicRecords,
  getFacilities,
  getFacilityReports,
  getStudents,
} from "@/lib/data/runtime-store";
import {
  Users,
  GraduationCap,
  BookOpen,
  ArrowRight,
  Download,
  Building2,
  AlertTriangle,
  Bot,
  Cpu,
} from "lucide-react";
import { MetricCard } from "@/components/dashboard/metric-card";
import { AcademicTrendChart } from "@/components/dashboard/academic-trend-chart";
import { FacilityStatusChart } from "@/components/dashboard/facility-status-chart";
import { AiInsightBanner } from "@/components/dashboard/ai-insight-banner";
import { RecentActivityFeed } from "@/components/dashboard/recent-activity-feed";
import { NeuralBrainOrb } from "@/components/ai/neural-brain-orb";
import { SynapseConnection } from "@/components/ai/synapse-connection";
import { ForbiddenAlert } from "@/components/dashboard/forbidden-alert";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const instant = false;

interface DashboardStats {
  totalStudents: number;
  activeStudents: number;
  totalTeachers: number;
  totalClasses: number;
  avgScore: number;
  achievementsTotal: number;
  facilityReportsPending: number;
  facilitiesGood: number;
  facilitiesMinor: number;
  facilitiesHeavy: number;
  facilityHealthPct: number;
}

interface AcademicTrendData {
  labels: string[];
  mipa: number[];
  ips: number[];
  benchmark: number[];
}

interface DashboardData {
  stats: DashboardStats;
  academicTrend?: AcademicTrendData;
  generatedAt: string;
  dataSource: string;
}

async function fetchDashboardData(): Promise<DashboardData | null> {
  try {
    const user = await getCurrentUser();
    if (!user) return null;

    const [students, academicRecords, facilities, facilityReports] = await Promise.all([
      getStudents(),
      getAcademicRecords(),
      getFacilities(),
      getFacilityReports(),
    ]);

    const totalStudents = students.length;
    const activeStudents = students.filter((s) => s.academicStatus === "Aktif").length;
    const scores = academicRecords.map((r) => r.score);
    const avgScore =
      scores.length > 0
        ? parseFloat((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1))
        : 0;

    const facilityReportsPending = facilityReports.filter((r) => r.status === "PENDING").length;
    const facilityReportsTotal = facilityReports.length;
    const facilitiesGood = facilities.filter((f) => f.conditionStatus === "GOOD").length;
    const facilitiesMinor = facilities.filter((f) => f.conditionStatus === "MINOR_DAMAGE").length;
    const facilitiesHeavy = facilities.filter((f) => f.conditionStatus === "HEAVY_DAMAGE").length;

    return {
      stats: {
        totalStudents,
        activeStudents,
        totalTeachers: INITIAL_TEACHERS.length,
        totalClasses: INITIAL_CLASSES.length,
        avgScore,
        achievementsTotal: INITIAL_ACHIEVEMENTS.length,
        facilityReportsPending,
        facilitiesGood,
        facilitiesMinor,
        facilitiesHeavy,
        facilityHealthPct: facilities.length
          ? parseFloat(((facilitiesGood / facilities.length) * 100).toFixed(1))
          : 100,
      },
      academicTrend: {
        labels: ["Sem 1 22/23", "Sem 2 22/23", "Sem 1 23/24", "Sem 2 23/24", "Sem 1 24/25"],
        mipa: [76.4, 77.8, 79.1, 81.3, 83.2],
        ips: [74.2, 75.1, 76.5, 78.0, 79.8],
        benchmark: [75, 75, 75, 75, 75],
      },
      generatedAt: new Date().toISOString(),
      dataSource: "live_neon_prisma",
    };
  } catch {
    return null;
  }
}

function fmt(n: number, decimals = 0): string {
  return n.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

async function LiveDashboardMetricsAndCharts() {
  const data = await fetchDashboardData();
  const s = data?.stats;
  const trend = data?.academicTrend;

  return (
    <>
      {!s ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-200/80 bg-amber-50/60 px-4 py-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Sesi belum terautentikasi atau gagal mengambil statistik terkini. Silakan masuk kembali untuk memuat data live.
            </span>
          </div>
          <Link href="/login">
            <Button variant="outline" size="sm">
              Masuk
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Total Siswa Aktif"
            value={fmt(s.activeStudents)}
            change={`${fmt(s.totalStudents)} Total`}
            isPositive={true}
            subtitle={`${s.totalClasses} Rombel`}
            icon={Users}
            badge="100% Terdata"
          />
          <MetricCard
            title="Dewan Guru"
            value={fmt(s.totalTeachers)}
            subtitle="Pendidik Tetap & Tamu"
            icon={GraduationCap}
            badge="Rasio Terjaga"
          />
          <MetricCard
            title="Rata-rata Nilai"
            value={fmt(s.avgScore, 1)}
            change={s.avgScore >= 75 ? "Melampaui KKM" : "Di Bawah KKM"}
            isPositive={s.avgScore >= 75}
            subtitle="KKM Standar 75.0"
            icon={BookOpen}
            badge={`${fmt(s.achievementsTotal)} Prestasi`}
          />
          <MetricCard
            title="Kondisi Ruang & Fasilitas"
            value={`${fmt(s.facilityHealthPct, 1)}%`}
            change={
              s.facilityReportsPending > 0
                ? `${s.facilityReportsPending} Perlu Cek`
                : "Semua Baik"
            }
            isPositive={s.facilityReportsPending === 0}
            subtitle={`${s.facilitiesGood} Baik · ${s.facilitiesMinor} Rusak Ringan`}
            icon={Building2}
            badge={`${fmt(s.facilitiesGood)} Ruang`}
          />
        </div>
      )}

      {/* Visualizations */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <AcademicTrendChart
          labels={trend?.labels}
          mipaSeries={trend?.mipa}
          ipsSeries={trend?.ips}
          targetBenchmark={trend?.benchmark}
        />
        <FacilityStatusChart
          goodCount={s?.facilitiesGood ?? 6}
          minorDamageCount={s?.facilitiesMinor ?? 2}
          heavyDamageCount={s?.facilitiesHeavy ?? 1}
          pendingReports={s?.facilityReportsPending ?? 2}
        />
      </div>
    </>
  );
}

function DashboardLiveSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="rounded-lg border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-[#111113] animate-pulse"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="h-3 w-24 rounded bg-zinc-200 dark:bg-zinc-800" />
              <div className="h-4 w-4 rounded bg-zinc-200 dark:bg-zinc-800" />
            </div>
            <div className="h-7 w-16 rounded bg-zinc-200 dark:bg-zinc-800 mb-3" />
            <div className="h-2.5 w-32 rounded bg-zinc-100 dark:bg-zinc-800/70" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="col-span-1 lg:col-span-2 h-84 rounded-lg border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-[#111113] animate-pulse" />
        <div className="col-span-1 h-84 rounded-lg border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-[#111113] animate-pulse" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const suggestedQueries = [
    "Berapa jumlah siswa aktif dan sebarannya per jurusan?",
    "Mata pelajaran apa yang memiliki tren nilai terendah semester ini?",
    "Fasilitas laboratorium mana yang memerlukan perbaikan mendesak?",
    "Buat ringkasan kondisi akademik untuk rapat dewan guru.",
  ];

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <ForbiddenAlert />
      </Suspense>

      {/* 1. Executive Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-2">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-2xl">
            Ringkasan Kondisi Sekolah
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Pantau nilai siswa, kehadiran, dan kondisi fasilitas SMKN 46 Jakarta · TA 2024/2025 Ganjil
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link href="/reports">
            <Button variant="outline" size="sm" className="rounded-full bg-white/75 backdrop-blur-md border-white/80 hover:bg-white">
              <Download className="h-3.5 w-3.5" />
              <span>Cetak Laporan</span>
            </Button>
          </Link>
          <Link href="/assistant">
            <Button variant="primary" size="sm" className="rounded-full">
              <Bot className="h-3.5 w-3.5" />
              <span>Tanya Asisten</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. Monochrome Frosted AI Assistant Strip */}
      <div className="flex items-center gap-4 rounded-2xl border border-white/80 dark:border-white/10 bg-white/65 dark:bg-zinc-900/60 backdrop-blur-xl px-5 py-3.5 shadow-[0_4px_24px_rgba(0,0,0,0.03)] animate-fade-up">
        <NeuralBrainOrb size="sm" />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">Asisten Pintar SchoolForSix</div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400">Siap membantu guru, staf, dan siswa · Data sekolah diperbarui langsung</div>
        </div>
        <SynapseConnection className="hidden md:block w-32 shrink-0 opacity-60 grayscale" />
        <Link href="/assistant">
          <Button variant="outline" size="sm" className="rounded-full bg-white/90 hover:bg-white border-zinc-200/80 text-zinc-900 shrink-0">
            Mulai Chat &rsaquo;
          </Button>
        </Link>
      </div>

      {/* 3. Live Metrics &amp; Charts (streamed via Suspense) */}
      <Suspense fallback={<DashboardLiveSkeleton />}>
        <LiveDashboardMetricsAndCharts />
      </Suspense>

      {/* 4. Priority Findings */}
      <AiInsightBanner />

      {/* 5. Activity Feed + AI Assistant Quick Launcher */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <RecentActivityFeed />

        <Card className="col-span-1 flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Tanya Asisten AI</CardTitle>
              <Bot className="h-4 w-4 text-zinc-400" />
            </div>
            <CardDescription>
              Analisis data sekolah terverifikasi menggunakan bahasa Indonesia alami.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-zinc-400">
                Pertanyaan cepat
              </span>
              {suggestedQueries.map((query, idx) => (
                <Link
                  key={idx}
                  href={`/assistant?q=${encodeURIComponent(query)}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-zinc-200/80 bg-zinc-50/50 px-3 py-2 text-xs text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100/70 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-300 dark:hover:bg-zinc-800 transition-colors"
                >
                  <span className="truncate">{query}</span>
                  <ArrowRight className="h-3 w-3 text-zinc-400 shrink-0" />
                </Link>
              ))}
            </div>

            <Link href="/assistant" className="w-full">
              <Button variant="primary" className="w-full justify-between">
                <span>Buka Percakapan</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
