/**
 * School Intelligence Dashboard — Live Data
 *
 * Server Component: fetches aggregated stats from /api/v1/analytics/dashboard
 * at request time so every page load reflects real data.
 */

import React from "react";
import Link from "next/link";
import { headers, cookies } from "next/headers";
import {
  Users,
  GraduationCap,
  Award,
  BookOpen,
  Sparkles,
  ArrowRight,
  Download,
  Calendar,
  Building2,
  AlertTriangle,
} from "lucide-react";
import { MetricCard } from "@/components/dashboard/metric-card";
import { AcademicTrendChart } from "@/components/dashboard/academic-trend-chart";
import { FacilityStatusChart } from "@/components/dashboard/facility-status-chart";
import { AiInsightBanner } from "@/components/dashboard/ai-insight-banner";
import { RecentActivityFeed } from "@/components/dashboard/recent-activity-feed";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DashboardStats {
  totalStudents: number;
  activeStudents: number;
  totalTeachers: number;
  totalClasses: number;
  avgScore: number;
  achievementsTotal: number;
  facilityReportsPending: number;
  facilityReportsTotal: number;
  facilitiesGood: number;
  facilitiesMinor: number;
  facilitiesHeavy: number;
  facilityHealthPct: number;
}

interface DashboardData {
  stats: DashboardStats;
  generatedAt: string;
  dataSource: string;
}

// ---------------------------------------------------------------------------
// Data fetching (server-side, forwards cookie for auth)
// ---------------------------------------------------------------------------

async function fetchDashboardData(): Promise<DashboardData | null> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("schoolmind_session");

    // Build the absolute URL — required for server-side fetch in Next.js
    const headerStore = await headers();
    const host = headerStore.get("host") ?? "localhost:3000";
    const proto = process.env.NODE_ENV === "production" ? "https" : "http";
    const baseUrl = `${proto}://${host}`;

    const res = await fetch(`${baseUrl}/api/v1/analytics/dashboard`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(sessionCookie ? { Cookie: `schoolmind_session=${sessionCookie.value}` } : {}),
      },
      // Revalidate every 60 seconds for near-real-time freshness
      next: { revalidate: 60 },
    });

    if (!res.ok) return null;
    const json = await res.json();
    if (!json.success) return null;
    return json.data as DashboardData;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fmt(n: number, decimals = 0): string {
  return n.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default async function DashboardPage() {
  const data = await fetchDashboardData();
  const stats = data?.stats;

  const suggestedQueries = [
    "Berapa jumlah siswa aktif dan sebarannya per jurusan?",
    "Mata pelajaran apa yang memiliki tren nilai terendah semester ini?",
    "Fasilitas laboratorium mana yang memerlukan perbaikan mendesak?",
    "Buat ringkasan kondisi akademik untuk rapat dewan guru.",
  ];

  return (
    <div className="space-y-6">
      {/* 1. Header & Welcome Area */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              School Intelligence Dashboard
            </h1>
            <Badge variant="indigo" className="gap-1 font-semibold">
              <Sparkles className="h-3 w-3" />
              Live Analytics
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pantau kondisi akademik, operasional, dan sarana{" "}
            <strong>SMAN 1 Prestasi Nusantara</strong> secara real-time.
            {data && (
              <span className="ml-1 text-emerald-600 dark:text-emerald-400">
                ● Data diperbarui {new Date(data.generatedAt).toLocaleTimeString("id-ID")}
              </span>
            )}
          </p>
        </div>

        {/* Global Filter & Actions */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 shadow-2xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-medium">2024/2025 • Ganjil</span>
          </div>

          <Link href="/reports">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Download className="h-3.5 w-3.5" />
              <span>Ekspor Laporan</span>
            </Button>
          </Link>

          <Link href="/assistant">
            <Button size="sm" className="gap-1.5 bg-indigo-600 hover:bg-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Asisten Grok</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* API Error Banner */}
      {!data && (
        <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Gagal memuat data dari server. Pastikan database terhubung dan sesi aktif, lalu muat
            ulang halaman.
          </span>
        </div>
      )}

      {/* 2. Key Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Siswa Aktif"
          value={stats ? fmt(stats.activeStudents) : "—"}
          change={stats ? `${fmt(stats.totalStudents)} Total` : undefined}
          isPositive={true}
          subtitle={
            stats
              ? `${stats.totalClasses} Rombongan Belajar`
              : "Memuat data..."
          }
          icon={Users}
          iconColor="text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400"
          badge={stats ? "100% Terdata" : "Memuat..."}
        />
        <MetricCard
          title="Dewan Guru & Pendidik"
          value={stats ? fmt(stats.totalTeachers) : "—"}
          subtitle="Pengajar Berdedikasi"
          icon={GraduationCap}
          iconColor="text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-400"
          badge="Tim Pendidik"
        />
        <MetricCard
          title="Rata-rata Nilai Sekolah"
          value={stats ? fmt(stats.avgScore, 1) : "—"}
          change={stats && stats.avgScore >= 75 ? "+Melampaui KKM" : "Di Bawah KKM"}
          isPositive={stats ? stats.avgScore >= 75 : true}
          subtitle="KKM Standar Nasional: 75.0"
          icon={BookOpen}
          iconColor="text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400"
          badge={stats ? `${fmt(stats.achievementsTotal)} Prestasi` : "—"}
        />
        <MetricCard
          title="Kesehatan Sarana & Prasarana"
          value={stats ? `${fmt(stats.facilityHealthPct, 1)}%` : "—"}
          change={
            stats
              ? stats.facilityReportsPending > 0
                ? `-${stats.facilityReportsPending} Laporan Pending`
                : "✓ Semua Tertangani"
              : undefined
          }
          isPositive={stats ? stats.facilityReportsPending === 0 : true}
          subtitle={
            stats
              ? `${stats.facilitiesGood} Prima · ${stats.facilitiesMinor} Minor · ${stats.facilitiesHeavy} Berat`
              : "Memuat data..."
          }
          icon={Building2}
          iconColor="text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400"
          badge={stats ? `${fmt(stats.facilitiesGood)} Unit Prima` : "—"}
        />
      </div>

      {/* 3. AI Generated Insight Cards */}
      <AiInsightBanner />

      {/* 4. Visualizations: Academic Trends & Facility Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <AcademicTrendChart />
        <FacilityStatusChart />
      </div>

      {/* 5. Recent Activity Feed + Quick AI Assistant Prompts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <RecentActivityFeed />

        {/* AI Assistant Quick Launcher Card */}
        <div className="col-span-1 rounded-xl border border-indigo-200/80 bg-linear-to-b from-indigo-50/50 via-white to-white p-5 shadow-xs dark:border-indigo-900/50 dark:from-indigo-950/30 dark:via-slate-900 dark:to-slate-900 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Tanya SchoolMind AI
                  </h3>
                  <p className="text-[11px] text-slate-500">Eksklusif xAI Grok Engine</p>
                </div>
              </div>
              <Badge variant="indigo" className="text-[10px]">
                Active
              </Badge>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Ajukan pertanyaan analitik menggunakan bahasa Indonesia alami. Asisten akan
              memverifikasi data riil dari basis data sekolah Anda tanpa halusinasi.
            </p>

            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Pertanyaan Populer:
              </span>
              {suggestedQueries.map((query, idx) => (
                <Link
                  key={idx}
                  href={`/assistant?q=${encodeURIComponent(query)}`}
                  className="block rounded-lg border border-slate-200/70 bg-white p-2 text-[11px] font-medium text-slate-700 hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:text-indigo-400 transition-colors truncate"
                >
                  &ldquo;{query}&rdquo;
                </Link>
              ))}
            </div>
          </div>

          <div className="pt-4">
            <Link href="/assistant" className="w-full">
              <Button className="w-full justify-between bg-indigo-600 hover:bg-indigo-700 text-white text-xs">
                <span>Buka Ruang Percakapan Penuh</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* 6. Data source footer */}
      {data && (
        <p className="text-center text-[10px] text-slate-400 dark:text-slate-600 pb-2">
          Sumber data:{" "}
          <span className="font-mono">{data.dataSource}</span> ·{" "}
          Diperbarui: {new Date(data.generatedAt).toLocaleString("id-ID")}
        </p>
      )}
    </div>
  );
}
