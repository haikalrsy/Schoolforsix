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
  Wrench,
  Bot,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  FileText,
  FileCheck2,
  ShieldCheck,
  History,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { cn } from "@/components/ui/card";
import { UserRoleName } from "@/types/rbac";

interface SidebarProps {
  currentRole?: UserRoleName;
  onRoleChange?: (role: UserRoleName) => void;
}

export function Sidebar({ currentRole = "SCHOOL_PRINCIPAL", onRoleChange }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  const navigationGroups = [
    {
      title: "Core",
      items: [
        { name: "Dashboard", href: "/", icon: LayoutDashboard },
        { name: "AI Assistant", href: "/assistant", icon: Bot, highlight: true },
      ],
    },
    {
      title: "School Data Center",
      items: [
        { name: "Siswa & Profil", href: "/data-center/students", icon: Users },
        { name: "Dewan Guru", href: "/data-center/teachers", icon: GraduationCap },
        { name: "Kelas & Jadwal", href: "/data-center/classes", icon: Layers },
        { name: "Nilai Akademik", href: "/data-center/academics", icon: BookOpen },
        { name: "Fasilitas & Aset", href: "/data-center/facilities", icon: Wrench },
      ],
    },
    {
      title: "AI & Analytics Hub",
      items: [
        { name: "Prediksi Akademik", href: "/analytics/predictive", icon: TrendingUp },
        { name: "Deteksi Anomali", href: "/analytics/anomalies", icon: AlertTriangle },
        { name: "Pusat Insight AI", href: "/insights", icon: Lightbulb },
        { name: "Dokumen RAG", href: "/knowledge", icon: FileText },
        { name: "Laporan Cerdas", href: "/reports", icon: FileCheck2 },
      ],
    },
    {
      title: "Governance",
      items: [
        { name: "Manajemen User", href: "/settings/users", icon: ShieldCheck },
        { name: "Audit Trail", href: "/settings/audit", icon: History },
      ],
    },
  ];

  return (
    <aside
      className={cn(
        "relative flex flex-col border-r border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-950 transition-all duration-300 ease-in-out z-20 select-none",
        collapsed ? "w-20" : "w-64"
      )}
    >
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-slate-100 dark:border-slate-900">
        <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-blue-600 text-white shadow-md shadow-indigo-500/20">
            <Sparkles className="h-4 w-4 animate-pulse" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
                SchoolMind
                <span className="text-[10px] font-semibold bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 px-1.5 py-0.2 rounded-full border border-indigo-200/60 dark:border-indigo-800/40">
                  AI
                </span>
              </span>
              <span className="text-[10px] text-slate-400 font-medium truncate max-w-[140px]">
                Intelligence Platform
              </span>
            </div>
          )}
        </Link>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 transition-colors"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navigationGroups.map((group, groupIdx) => (
          <div key={groupIdx} className="space-y-1">
            {!collapsed && (
              <h4 className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400/80 mb-2">
                {group.title}
              </h4>
            )}
            {group.items.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-all duration-150",
                    isActive
                      ? "bg-indigo-600 text-white shadow-xs font-semibold"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-200",
                    item.highlight && !isActive && "text-indigo-600 dark:text-indigo-400 font-semibold",
                    collapsed && "justify-center px-0"
                  )}
                  title={collapsed ? item.name : undefined}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      isActive
                        ? "text-white"
                        : item.highlight
                        ? "text-indigo-600 dark:text-indigo-400"
                        : "text-slate-500 group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-slate-200"
                    )}
                  />
                  {!collapsed && (
                    <span className="flex-1 truncate">{item.name}</span>
                  )}
                  {!collapsed && item.highlight && !isActive && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      Grok
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </div>

      {/* Role Switcher Sandbox (For Multi-Persona Demo & Verification) */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-900 bg-slate-50/60 dark:bg-slate-900/40">
        {!collapsed ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                Persona Simulasi:
              </span>
              <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                Active
              </span>
            </div>
            <select
              value={currentRole}
              onChange={(e) => onRoleChange?.(e.target.value as UserRoleName)}
              className="w-full text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md py-1 px-2 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            >
              <option value="SUPER_ADMIN">SUPER_ADMIN (Global Admin)</option>
              <option value="SCHOOL_PRINCIPAL">SCHOOL_PRINCIPAL (Kepsek)</option>
              <option value="TEACHER">TEACHER (Guru Pengampu)</option>
              <option value="ADMIN_STAFF">ADMIN_STAFF (Tata Usaha)</option>
              <option value="STUDENT">STUDENT (Siswa)</option>
              <option value="PARENT">PARENT (Orang Tua / Wali)</option>
            </select>
          </div>
        ) : (
          <div
            className="flex items-center justify-center p-1 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-bold text-xs"
            title={`Active Persona: ${currentRole}`}
          >
            {currentRole.substring(0, 2)}
          </div>
        )}
      </div>
    </aside>
  );
}
