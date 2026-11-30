"use client";

import React from "react";
import Link from "next/link";
import { Search, Bot, Bell, Shield, Calendar, School } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { UserRoleName } from "@/types/rbac";

interface TopbarProps {
  currentRole?: UserRoleName;
  onSearchOpen?: () => void;
}

export function Topbar({ currentRole = "SCHOOL_PRINCIPAL" }: TopbarProps) {
  return (
    <header className="sticky top-0 z-10 flex h-16 w-full items-center justify-between border-b border-slate-200/80 bg-white/95 px-6 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
      {/* Left: School Context & Global Search */}
      <div className="flex items-center gap-6">
        <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <School className="h-4 w-4 text-indigo-600" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            SMAN 1 Prestasi Nusantara
          </span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span>TA 2024/2025 Ganjil</span>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative w-64 md:w-80">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari siswa, guru, kelas, atau berkas... (⌘K)"
            className="h-8.5 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          />
        </div>
      </div>

      {/* Right: AI Quick Action, Notifications, & Profile */}
      <div className="flex items-center gap-3">
        {/* Flagship AI Shortcut */}
        <Link
          href="/assistant"
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-indigo-700 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:from-indigo-700 hover:to-indigo-800 transition-all duration-150"
        >
          <Bot className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Tanya AI Grok</span>
        </Link>

        {/* Notification Bell */}
        <button
          className="relative flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-900 transition-colors"
          title="Notifikasi Sistem"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500" />
        </button>

        {/* User Card */}
        <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200 dark:border-slate-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs dark:bg-indigo-950 dark:text-indigo-300">
            {currentRole === "SUPER_ADMIN" ? "SA" : currentRole === "SCHOOL_PRINCIPAL" ? "KS" : currentRole === "TEACHER" ? "GR" : "US"}
          </div>
          <div className="hidden md:flex flex-col text-left">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {currentRole === "SCHOOL_PRINCIPAL"
                ? "Dr. H. Bambang, M.Pd."
                : currentRole === "TEACHER"
                ? "Siti Rahmawati, S.Pd."
                : currentRole === "SUPER_ADMIN"
                ? "Administrator Utama"
                : "Pengguna Terverifikasi"}
            </span>
            <div className="flex items-center gap-1">
              <Shield className="h-2.5 w-2.5 text-indigo-500" />
              <Badge variant="indigo" className="text-[9px] px-1.5 py-0">
                {currentRole}
              </Badge>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
