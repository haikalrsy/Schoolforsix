"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  LayoutDashboard,
  Bot,
  Users,
  GraduationCap,
  Layers,
  BookOpen,
  Wrench,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  FileText,
  FileCheck2,
  ShieldCheck,
  History,
  CornerDownLeft,
  Sparkles,
} from "lucide-react";
import { cn } from "@/components/ui/card";

interface CommandItem {
  id: string;
  label: string;
  subtitle?: string;
  group: "Navigasi" | "Tanya AI Grok" | "Aksi Cepat";
  href: string;
  shortcut?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const COMMAND_ITEMS: CommandItem[] = [
  { id: "dash", label: "Dashboard Utama", subtitle: "Ringkasan eksekutif & statistik sekolah", group: "Navigasi", href: "/", shortcut: "G D", icon: LayoutDashboard },
  { id: "ai", label: "AI School Assistant", subtitle: "Tanya jawab analitik berbasis xAI Grok", group: "Navigasi", href: "/assistant", shortcut: "G A", icon: Bot },
  { id: "tryout", label: "LMS Tryout TKA & SNBT", subtitle: "Pilih Prodi PTN & latihan soal TKA/SNBT", group: "Navigasi", href: "/tryout", icon: Sparkles },
  { id: "students", label: "Siswa & Profil", subtitle: "Data peserta didik, nilai rata-rata & ekspor", group: "Navigasi", href: "/data-center/students", icon: Users },
  { id: "teachers", label: "Dewan Guru", subtitle: "Direktori pendidik & mata pelajaran", group: "Navigasi", href: "/data-center/teachers", icon: GraduationCap },
  { id: "classes", label: "Kelas & Jadwal", subtitle: "Rombongan belajar & mata pelajaran", group: "Navigasi", href: "/data-center/classes", icon: Layers },
  { id: "academics", label: "Nilai Akademik", subtitle: "Rekap nilai asesmen & ketuntasan KKM", group: "Navigasi", href: "/data-center/academics", icon: BookOpen },
  { id: "facilities", label: "Fasilitas & Aset", subtitle: "Inventaris sarana & status kelayakan", group: "Navigasi", href: "/data-center/facilities", icon: Wrench },
  { id: "predictive", label: "Prediksi Akademik", subtitle: "Regresi tren & segmentasi K-Means", group: "Navigasi", href: "/analytics/predictive", icon: TrendingUp },
  { id: "anomalies", label: "Deteksi Anomali", subtitle: "Outlier Z-Score insiden fasilitas", group: "Navigasi", href: "/analytics/anomalies", icon: AlertTriangle },
  { id: "insights", label: "Pusat Wawasan AI", subtitle: "Temuan & rekomendasi berbasis bukti", group: "Navigasi", href: "/insights", icon: Lightbulb },
  { id: "knowledge", label: "Dokumen RAG", subtitle: "Pencarian semantik dokumen resmi sekolah", group: "Navigasi", href: "/knowledge", icon: FileText },
  { id: "reports", label: "Laporan Cerdas", subtitle: "Unduh laporan PDF & Excel resmi", group: "Navigasi", href: "/reports", icon: FileCheck2 },
  { id: "users", label: "Manajemen User", subtitle: "Kontrol akses & matriks RBAC", group: "Navigasi", href: "/settings/users", icon: ShieldCheck },
  { id: "audit", label: "Audit Trail", subtitle: "Log aktivitas sistem & keamanan", group: "Navigasi", href: "/settings/audit", icon: History },
  {
    id: "ai-q1",
    label: "Ringkas kondisi akademik bulan ini",
    subtitle: "Jalankan di Asisten AI",
    group: "Tanya AI Grok",
    href: `/assistant?q=${encodeURIComponent("Buat ringkasan kondisi akademik sekolah saat ini beserta rekomendasi prioritas.")}`,
    icon: Sparkles,
  },
  {
    id: "ai-q2",
    label: "Cek laporan fasilitas rusak yang pending",
    subtitle: "Jalankan di Asisten AI",
    group: "Tanya AI Grok",
    href: `/assistant?q=${encodeURIComponent("Fasilitas apa saja yang memiliki laporan kerusakan pending dan butuh perbaikan mendesak?")}`,
    icon: Wrench,
  },
  {
    id: "ai-q3",
    label: "Identifikasi mata pelajaran nilai terendah",
    subtitle: "Jalankan di Asisten AI",
    group: "Tanya AI Grok",
    href: `/assistant?q=${encodeURIComponent("Mata pelajaran apa yang memiliki rata-rata nilai terendah semester ini?")}`,
    icon: TrendingUp,
  },
];

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMAND_ITEMS;
    return COMMAND_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.subtitle?.toLowerCase().includes(q) ?? false) ||
        item.group.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const executeItem = (item: CommandItem) => {
    onOpenChange(false);
    router.push(item.href);
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onOpenChange(false);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === "Enter" && filtered[activeIndex]) {
        e.preventDefault();
        executeItem(filtered[activeIndex]);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, filtered, activeIndex, onOpenChange]);

  if (!open) return null;

  const groups = Array.from(new Set(filtered.map((i) => i.group)));

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4 bg-zinc-950/40 backdrop-blur-[2px]"
      onClick={() => onOpenChange(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#141416] text-zinc-900 dark:text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-3 px-4 h-12 border-b border-zinc-200/80 dark:border-zinc-800">
          <Search className="h-4 w-4 text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari halaman, data sekolah, atau perintah AI..."
            className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-hidden"
          />
          <button
            type="button"
            onClick={() => executeItem(COMMAND_ITEMS[1])}
            className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors cursor-pointer"
          >
            <span>Quick AI</span>
            <kbd className="rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 text-[10px] font-mono text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
              ⇥
            </kbd>
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-3">
          {filtered.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-xs font-medium text-zinc-500">
                Tidak ada hasil untuk &ldquo;{query}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  router.push(`/assistant?q=${encodeURIComponent(query)}`);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                Tanyakan langsung ke AI Grok
              </button>
            </div>
          ) : (
            groups.map((groupName) => (
              <div key={groupName} className="space-y-0.5">
                <div className="px-2.5 py-1 text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                  {groupName}
                </div>
                {filtered
                  .filter((item) => item.group === groupName)
                  .map((item) => {
                    const flatIndex = filtered.indexOf(item);
                    const isSelected = flatIndex === activeIndex;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(flatIndex)}
                        onClick={() => executeItem(item)}
                        className={cn(
                          "w-full flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer",
                          isSelected
                            ? "bg-zinc-100 text-zinc-950 dark:bg-zinc-800/80 dark:text-white"
                            : "text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-900/50"
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={cn(
                              "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border",
                              isSelected
                                ? "border-zinc-300 bg-white text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                                : "border-zinc-200/80 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
                            )}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </div>
                          <div className="flex items-baseline gap-2 truncate">
                            <span className="text-xs font-medium truncate">{item.label}</span>
                            {item.subtitle && (
                              <span className="hidden sm:inline text-[11px] text-zinc-400 truncate">
                                {item.subtitle}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.shortcut ? (
                            <div className="hidden sm:flex items-center gap-1">
                              {item.shortcut.split(" ").map((k) => (
                                <kbd
                                  key={k}
                                  className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-mono text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400"
                                >
                                  {k}
                                </kbd>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[11px] text-zinc-400">
                              {item.group === "Tanya AI Grok" ? "Prompt" : "Page"}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
              </div>
            ))
          )}
        </div>

        {/* Raycast-style Footer Bar */}
        <div className="flex items-center justify-between px-4 h-9 border-t border-zinc-200/80 bg-zinc-50/80 text-[11px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">SchoolForSix</span>
            <span className="text-zinc-300 dark:text-zinc-700">·</span>
            <span>Command Menu</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span>Buka</span>
              <kbd className="inline-flex h-4 items-center rounded border border-zinc-200 bg-white px-1 text-[10px] font-mono dark:border-zinc-700 dark:bg-zinc-800">
                <CornerDownLeft className="h-2.5 w-2.5" />
              </kbd>
            </span>
            <span className="flex items-center gap-1">
              <span>Tutup</span>
              <kbd className="inline-flex h-4 items-center rounded border border-zinc-200 bg-white px-1 text-[10px] font-mono dark:border-zinc-700 dark:bg-zinc-800">
                ESC
              </kbd>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
