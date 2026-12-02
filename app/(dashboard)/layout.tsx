"use client";

import React, { useState, useEffect } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { CommandPalette } from "@/components/layout/command-palette";
import { UserRoleName } from "@/types/rbac";

interface ActiveUserInfo {
  fullName: string;
  role: UserRoleName;
  email: string;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [activeUser, setActiveUser] = useState<ActiveUserInfo | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync authenticated session user from /api/v1/auth/me
  useEffect(() => {
    let mounted = true;
    fetch("/api/v1/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (mounted && json?.success && json.data?.user) {
          setActiveUser({
            fullName: json.data.user.fullName,
            role: json.data.user.role,
            email: json.data.user.email,
          });
        }
      })
      .catch(() => {
        // Fallback silently if offline
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Global Cmd+K / Ctrl+K shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const currentRole: UserRoleName = activeUser?.role ?? "SCHOOL_PRINCIPAL";

  return (
    <div className="relative flex h-screen w-full overflow-hidden bg-[#dfe2e6] dark:bg-[#09090b]">
      {/* Sunlit Architectural Monochrome Glass Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.82)_0%,rgba(232,235,240,0.45)_32%,rgba(255,255,255,0.72)_54%,rgba(212,216,222,0.55)_78%,rgba(245,246,248,0.85)_100%)] dark:bg-[radial-gradient(circle_at_20%_15%,rgba(255,255,255,0.05)_0%,transparent_45%),radial-gradient(circle_at_80%_80%,rgba(255,255,255,0.03)_0%,transparent_45%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-24 right-16 z-0 h-96 w-[34rem] rotate-12 rounded-full bg-white/70 blur-3xl dark:bg-white/[0.03]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 left-1/4 z-0 h-80 w-[28rem] -rotate-6 rounded-full bg-zinc-300/45 blur-3xl dark:bg-white/[0.02]"
      />
      {/* Desktop Rail + Mobile Slide-over Drawer */}
      <div className="relative z-10 flex h-full w-full overflow-hidden">
      <Sidebar
        currentRole={currentRole}
        userName={activeUser?.fullName}
        mobileOpen={mobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <Topbar
          currentRole={currentRole}
          userName={activeUser?.fullName}
          onSearchOpen={() => setCommandOpen(true)}
          onMenuOpen={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-7">
          <div className="mx-auto max-w-6xl space-y-6">{children}</div>
        </main>
      </div>

      {/* Global Command Palette */}
      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
      </div>
    </div>
  );
}
