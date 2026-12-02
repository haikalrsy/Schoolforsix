"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Mail, ArrowRight, ShieldCheck, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { NeuralBrainOrb } from "@/components/ai/neural-brain-orb";
import { DEMO_USERS } from "@/lib/data/mock-school-data";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMessage(
          data.error || "Gagal masuk. Periksa kembali email dan kata sandi."
        );
        setIsLoading(false);
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setErrorMessage("Koneksi gagal. Silakan coba lagi.");
      setIsLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center items-center bg-[#f8fafc] bg-[radial-gradient(ellipse_at_top_left,_rgba(99,102,241,0.12),_transparent_50%),radial-gradient(ellipse_at_bottom_right,_rgba(16,185,129,0.08),_transparent_50%)] dark:bg-[#09090b] dark:bg-[radial-gradient(ellipse_at_top_left,_rgba(99,102,241,0.16),_transparent_50%)] p-4 sm:p-6">
      <div className="absolute top-4 right-4">
        <ThemeToggle showLabel={true} />
      </div>

      <div className="w-full max-w-sm space-y-6 animate-fade-up">
        {/* Neural Brand Header */}
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <img
              src="/images/logo-smkn46.png"
              alt="Logo SMKN 46 Jakarta"
              className="h-14 w-14 rounded-2xl object-contain bg-white/90 p-1.5 border border-zinc-200/80 shadow-sm"
            />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Masuk ke SchoolForSix
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Sistem Sekolah Pintar · SMKN 46 Jakarta
            </p>
          </div>
        </div>

        {/* Auth Surface */}
        <div className="rounded-xl border border-zinc-200/70 bg-white/75 backdrop-blur-xl p-6 shadow-[0_4px_24px_rgba(15,23,42,0.06)] dark:border-white/10 dark:bg-zinc-900/70">
          {errorMessage && (
            <div className="mb-4 rounded-md bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/60 p-3 flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Email Sekolah
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@smkn46.sch.id"
                  className="pl-8.5 h-9"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Kata Sandi
                </label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 transition-colors"
                >
                  Lupa sandi?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pl-8.5 h-9"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              isLoading={isLoading}
              className="w-full h-9 mt-1"
            >
              <span>Masuk</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </form>

          {/* Quick Demo Persona Switcher */}
          <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block text-center">
              Pilih cepat akun percobaan (klik lalu tekan Masuk)
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {DEMO_USERS.filter((u) => ["1", "2", "5", "6", "8"].includes(u.id)).map((user) => {
                const roleLabel =
                  user.role === "SUPER_ADMIN"
                    ? "Super Admin"
                    : user.role === "SCHOOL_PRINCIPAL"
                    ? "Kepala Sekolah"
                    : user.role === "ADMIN_STAFF"
                    ? "Staf Sarpras"
                    : user.role === "STUDENT"
                    ? "Siswa (Fadhil)"
                    : "Orang Tua";

                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => handleQuickLogin(user.email, user.passwordPlain)}
                    className="text-left px-2.5 py-1.5 rounded-md border border-zinc-200/80 hover:bg-zinc-50 hover:border-zinc-300 dark:border-zinc-800 dark:hover:bg-zinc-800/70 transition-colors text-[11px] text-zinc-700 dark:text-zinc-300 truncate cursor-pointer"
                    title={`${user.role}: ${user.fullName}`}
                  >
                    <span className="font-medium block truncate">{roleLabel}</span>
                    <span className="text-[10px] text-zinc-400 truncate block">
                      {user.email}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="pt-1">
              <span className="text-[10px] font-medium text-zinc-400 block mb-1">
                Akun Guru Wali Kelas (5 Jurusan):
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {DEMO_USERS.filter((u) => u.role === "TEACHER").map((teacher) => (
                  <button
                    key={teacher.id}
                    type="button"
                    onClick={() => handleQuickLogin(teacher.email, teacher.passwordPlain)}
                    className="text-left px-2.5 py-1.5 rounded-md border border-zinc-200/80 hover:bg-zinc-50 hover:border-zinc-300 dark:border-zinc-800 dark:hover:bg-zinc-800/70 transition-colors text-[11px] text-zinc-700 dark:text-zinc-300 truncate cursor-pointer"
                    title={`${teacher.fullName} (${teacher.email})`}
                  >
                    <span className="font-medium block truncate">{teacher.fullName}</span>
                    <span className="text-[10px] text-zinc-400 truncate block">{teacher.email}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Security Footer */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
          <ShieldCheck className="h-3.5 w-3.5 text-zinc-400" />
          <span>Sesi terenkripsi · Kontrol akses berbasis peran</span>
        </div>
      </div>
    </div>
  );
}
