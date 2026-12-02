"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Search, Bot, Menu, LogOut } from "lucide-react";
import { UserRoleName } from "@/types/rbac";
import { ThemeToggle } from "@/components/theme/theme-toggle";

interface TopbarProps {
  currentRole?: UserRoleName;
  userName?: string;
  onSearchOpen?: () => void;
  onMenuOpen?: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  "/": "Beranda",
  "/assistant": "Tanya Asisten",
  "/tryout": "LMS Tryout TKA & SNBT",
  "/certificates": "Portofolio & Scan Sertifikat AI",
  "/data-center/students": "Data Sekolah / Data Siswa",
  "/data-center/teachers": "Data Sekolah / Data Guru",
  "/data-center/classes": "Data Sekolah / Kelas & Pelajaran",
  "/data-center/academics": "Data Sekolah / Daftar Nilai",
  "/data-center/facilities": "Data Sekolah / Ruang & Fasilitas",
  "/analytics/predictive": "Pantau / Perkiraan Nilai",
  "/analytics/anomalies": "Pantau / Masalah Fasilitas",
  "/insights": "Saran Pintar",
  "/knowledge": "Panduan Sekolah",
  "/reports": "Cetak Laporan",
  "/settings/users": "Pengaturan / Akun Pengguna",
  "/settings/audit": "Pengaturan / Catatan Aktivitas",
};

const ROLE_PERSONA: Record<UserRoleName, { name: string; initials: string; label: string }> = {
  SUPER_ADMIN: { name: "Administrator", initials: "SA", label: "Super Admin" },
  SCHOOL_PRINCIPAL: { name: "Osda Ida P. Manurung", initials: "KS", label: "Kepala Sekolah" },
  TEACHER: { name: "Reni, S.Pd.", initials: "GR", label: "Guru" },
  ADMIN_STAFF: { name: "Staff Tata Usaha", initials: "TU", label: "Tata Usaha" },
  STUDENT: { name: "Ahmad Fadhil", initials: "SW", label: "Siswa" },
  PARENT: { name: "Ir. Budi Santoso", initials: "OT", label: "Orang Tua" },
};

function getInitials(name?: string, fallbackInitials?: string): string {
  if (!name) return fallbackInitials ?? "SM";
  const parts = name.replace(/[^a-zA-Z\s]/g, "").trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function Topbar({
  currentRole = "SCHOOL_PRINCIPAL",
  userName,
  onSearchOpen,
  onMenuOpen,
}: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const pageTitle = ROUTE_TITLES[pathname] ?? "SchoolForSix";
  const persona = ROLE_PERSONA[currentRole];
  const displayName = userName || persona.name;
  const displayInitials = userName ? getInitials(userName, persona.initials) : persona.initials;

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  };

  return (
    <header className="sticky top-0 z-10 flex h-16 w-full items-center justify-between px-4 md:px-8 bg-transparent">
      {/* Left: Mobile Menu + Floating Frosted Search Pill */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuOpen}
          className="flex lg:hidden h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-white/65 backdrop-blur-xl text-zinc-700 hover:bg-white/90 dark:border-white/10 dark:bg-zinc-900/70 dark:text-zinc-300 cursor-pointer"
          aria-label="Buka menu navigasi"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Interactive Command Palette Trigger (matching reference search pill) */}
        <button
          type="button"
          onClick={onSearchOpen}
          className="flex h-9 w-52 sm:w-80 items-center justify-between rounded-full border border-white/80 bg-white/65 px-4 text-xs text-zinc-500 backdrop-blur-xl shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:bg-white/85 dark:border-white/10 dark:bg-zinc-900/65 dark:text-zinc-400 transition-all cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            <span className="truncate">Cari fitur, data, atau perintah...</span>
          </span>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded-full border border-zinc-200/80 bg-white/80 px-2 py-0.5 text-[10px] font-mono text-zinc-400 dark:border-zinc-700 dark:bg-zinc-800">
            ⌘K
          </kbd>
        </button>

        <span className="hidden xl:inline text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate pl-2">
          {pageTitle}
        </span>
      </div>

      {/* Right: AI Shortcut + Theme + Profile */}
      <div className="flex items-center gap-2.5">

        {/* Monochrome AI Shortcut */}
        <Link
          href="/assistant"
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-zinc-900 px-3 text-xs font-medium text-white shadow-xs hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors"
        >
          <Bot className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Tanya AI</span>
        </Link>

        {/* Light / Dark Mode Toggle */}
        <ThemeToggle showLabel={false} />

        {/* User Profile Pill */}
        <div className="flex items-center gap-2 pl-2 border-l border-zinc-200 dark:border-zinc-800">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-white text-[11px] font-semibold dark:bg-zinc-100 dark:text-zinc-900">
            {displayInitials}
          </div>
          <div className="hidden md:flex flex-col leading-tight max-w-[140px]">
            <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
              {displayName}
            </span>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
              {persona.label}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title="Keluar / Ganti Akun"
            aria-label="Keluar dari sistem"
            className="ml-1 flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
