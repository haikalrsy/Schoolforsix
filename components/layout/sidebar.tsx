"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Layers,
  BookOpen,
  Bot,
  TrendingUp,
  Lightbulb,
  FileText,
  FileCheck2,
  ShieldCheck,
  History,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Lock,
  ArrowLeftRight,
  ClipboardCheck,
  Award,
} from "lucide-react";
import { cn } from "@/components/ui/card";
import { UserRoleName } from "@/types/rbac";

interface SidebarProps {
  currentRole?: UserRoleName;
  userName?: string;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

const ROLE_ALLOWED_ROUTES: Record<string, UserRoleName[]> = {
  "/analytics/predictive": ["SUPER_ADMIN", "SCHOOL_PRINCIPAL"],
  "/settings/users": ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "ADMIN_STAFF"],
  "/settings/audit": ["SUPER_ADMIN"],
  "/reports": ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "ADMIN_STAFF"],
  "/knowledge": ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER", "ADMIN_STAFF"],
  "/insights": ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER"],
};

const ROLE_LABELS: Record<UserRoleName, string> = {
  SUPER_ADMIN: "Admin Utama",
  SCHOOL_PRINCIPAL: "Kepala Sekolah",
  TEACHER: "Guru",
  ADMIN_STAFF: "Staf Tata Usaha",
  STUDENT: "Siswa",
  PARENT: "Orang Tua / Wali",
};

const NAVIGATION_GROUPS = [
  {
    title: "Menu Utama",
    items: [
      { name: "Beranda", href: "/", icon: LayoutDashboard },
      { name: "Tanya Asisten", href: "/assistant", icon: Bot },
      { name: "Tryout TKA & SNBT", href: "/tryout", icon: ClipboardCheck },
      { name: "Sertifikat & Scan AI", href: "/certificates", icon: Award },
    ],
  },
  {
    title: "Data Sekolah",
    items: [
      { name: "Data Siswa", href: "/data-center/students", icon: Users },
      { name: "Data Guru", href: "/data-center/teachers", icon: GraduationCap },
      { name: "Kelas & Pelajaran", href: "/data-center/classes", icon: Layers },
      { name: "Daftar Nilai", href: "/data-center/academics", icon: BookOpen },
    ],
  },
  {
    title: "Pantau & Laporan",
    items: [
      { name: "Perkiraan Nilai", href: "/analytics/predictive", icon: TrendingUp },
      { name: "Saran Pintar", href: "/insights", icon: Lightbulb },
      { name: "Panduan Sekolah", href: "/knowledge", icon: FileText },
      { name: "Cetak Laporan", href: "/reports", icon: FileCheck2 },
    ],
  },
  {
    title: "Pengaturan",
    items: [
      { name: "Akun Pengguna", href: "/settings/users", icon: ShieldCheck },
      { name: "Catatan Aktivitas", href: "/settings/audit", icon: History },
    ],
  },
];

export function Sidebar({
  currentRole = "SCHOOL_PRINCIPAL",
  userName,
  mobileOpen = false,
  onMobileClose,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  const sidebarContent = (isMobileDrawer: boolean) => (
    <div className="flex h-full flex-col bg-white/60 backdrop-blur-2xl dark:bg-[#0c0c0e]/70 select-none">
      {/* Brand Header */}
      <div className="flex h-14 items-center justify-between px-3.5 border-b border-zinc-200/70 dark:border-white/10">
        <Link
          href="/"
          onClick={() => isMobileDrawer && onMobileClose?.()}
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <img
            src="/images/logo-smkn46.png"
            alt="Logo SMKN 46 Jakarta"
            className="h-8 w-8 shrink-0 rounded-lg object-contain bg-white/90 p-0.5 border border-zinc-200/70 shadow-xs"
          />
          {(!collapsed || isMobileDrawer) && (
            <div className="flex flex-col leading-none">
              <span className="text-[13px] font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                SchoolForSix
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate max-w-[136px]">
                SMKN 46 Jakarta
              </span>
            </div>
          )}
        </Link>

        {isMobileDrawer ? (
          <button
            type="button"
            onClick={onMobileClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            aria-label="Tutup menu"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-200/60 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
            title={collapsed ? "Perluas menu" : "Ciutkan menu"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-3.5 w-3.5" />
            ) : (
              <PanelLeftClose className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5" aria-label="Sidebar">
        {NAVIGATION_GROUPS.map((group) => (
          <div key={group.title} className="space-y-0.5">
            {(!collapsed || isMobileDrawer) && (
              <div className="px-2.5 pb-1.5 text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const isActive =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              const Icon = item.icon;
              const allowedRoles = ROLE_ALLOWED_ROUTES[item.href];
              const isRestricted = allowedRoles ? !allowedRoles.includes(currentRole) : false;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => isMobileDrawer && onMobileClose?.()}
                  className={cn(
                    "group flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[13px] transition-all duration-150",
                    isActive
                      ? "bg-white/95 text-zinc-950 font-medium shadow-[0_1px_4px_rgba(0,0,0,0.06)] dark:bg-white/10 dark:text-zinc-50 dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
                      : isRestricted
                      ? "text-zinc-400 hover:bg-white/50 dark:text-zinc-600 dark:hover:bg-zinc-800/30"
                      : "text-zinc-600 hover:bg-white/65 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-200",
                    collapsed && !isMobileDrawer && "justify-center px-0"
                  )}
                  title={
                    collapsed && !isMobileDrawer
                      ? isRestricted
                        ? `${item.name} (Khusus Pimpinan / Admin)`
                        : item.name
                      : isRestricted
                      ? "Menu ini khusus untuk peran tertentu"
                      : undefined
                  }
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      isActive
                        ? "text-indigo-600 dark:text-indigo-400"
                        : isRestricted
                        ? "text-zinc-300 dark:text-zinc-600"
                        : "text-zinc-400 group-hover:text-zinc-700 dark:text-zinc-500 dark:group-hover:text-zinc-300"
                    )}
                  />
                  {(!collapsed || isMobileDrawer) && (
                    <>
                      <span className="flex-1 truncate">{item.name}</span>
                      {isRestricted && (
                        <Lock className="h-3 w-3 text-zinc-300 dark:text-zinc-600 shrink-0" />
                      )}
                    </>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Active Session Role Footer */}
      <div className="p-3 border-t border-zinc-200/70 dark:border-white/10">
        {!collapsed || isMobileDrawer ? (
          <div className="rounded-lg border border-zinc-200/80 bg-white/70 backdrop-blur-sm px-2.5 py-2 dark:border-white/10 dark:bg-zinc-900/60 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-zinc-400 dark:text-zinc-500">
                Masuk sebagai
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Aktif
              </span>
            </div>
            <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
              {ROLE_LABELS[currentRole]}
            </div>
            {userName && (
              <div className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                {userName}
              </div>
            )}
            <Link
              href="/login"
              onClick={() => isMobileDrawer && onMobileClose?.()}
              className="mt-1 flex items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50/80 px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300 dark:hover:bg-zinc-700/70 transition-colors"
            >
              <ArrowLeftRight className="h-3 w-3" />
              <span>Ganti Akun</span>
            </Link>
          </div>
        ) : (
          <Link
            href="/login"
            className="flex h-7 items-center justify-center rounded-md border border-zinc-200 bg-white/80 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 font-semibold text-[11px]"
            title={`Masuk sebagai: ${ROLE_LABELS[currentRole]} — Klik untuk ganti akun`}
          >
            {currentRole.substring(0, 2)}
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          "hidden lg:flex flex-col border-r border-zinc-200/70 dark:border-white/10 transition-[width] duration-200 ease-out shrink-0 z-20",
          collapsed ? "w-16" : "w-60"
        )}
      >
        {sidebarContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/40 backdrop-blur-xs"
            onClick={onMobileClose}
            aria-hidden="true"
          />
          <aside className="relative flex w-64 max-w-[80vw] flex-col border-r border-zinc-200 dark:border-zinc-800 shadow-xl z-10">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
