"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sparkles, Lock, Mail, ArrowRight, ShieldCheck, School, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
        setErrorMessage(data.error || "Gagal masuk. Periksa kembali email dan kata sandi.");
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
    <div className="min-h-screen flex flex-col justify-center items-center bg-slate-50/70 dark:bg-slate-950 p-4 sm:p-6">
      {/* Background Accent Gradient */}
      <div className="absolute top-0 inset-x-0 h-80 bg-linear-to-b from-indigo-100/40 via-transparent to-transparent pointer-events-none dark:from-indigo-950/20" />

      <div className="w-full max-w-md space-y-6 relative z-10">
        {/* Header Branding */}
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-500/25 mb-1">
            <Sparkles className="h-6 w-6" />
          </div>
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              SchoolMind
            </h1>
            <Badge variant="indigo" className="text-xs font-semibold">
              AI Platform
            </Badge>
          </div>
          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <School className="h-3.5 w-3.5 text-indigo-600" />
            <span>SMA Negeri 1 Prestasi Nusantara</span>
          </div>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-1 pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Masuk ke Portal Intelijen
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gunakan akun resmi sekolah Anda yang telah terdaftar.
            </p>
          </div>

          {errorMessage && (
            <div className="mb-4 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 p-3 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Alamat Email Sekolah
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@nusantara.sch.id"
                  className="pl-9 h-10 text-xs"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Kata Sandi
                </label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                >
                  Lupa sandi?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pl-9 h-10 text-xs"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              isLoading={isLoading}
              className="w-full h-10 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs gap-2 mt-2"
            >
              <span>Masuk Sekarang</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </form>

          {/* Quick Demo Persona Switcher */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block text-center">
              Akses Cepat Pengujian Persona (Demo):
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {DEMO_USERS.slice(1, 5).map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => handleQuickLogin(user.email, user.passwordPlain)}
                  className="text-left p-1.5 rounded-md border border-slate-200/70 hover:bg-indigo-50/50 hover:border-indigo-300 dark:border-slate-800 dark:hover:bg-slate-800/80 transition-all text-[10px] text-slate-700 dark:text-slate-300 truncate"
                  title={`${user.role}: ${user.fullName}`}
                >
                  <span className="font-semibold block truncate">
                    {user.role === "SCHOOL_PRINCIPAL"
                      ? "Kepala Sekolah"
                      : user.role === "TEACHER"
                      ? user.fullName.split(",")[0]
                      : user.role === "ADMIN_STAFF"
                      ? "Staf Sarpras"
                      : user.role}
                  </span>
                  <span className="text-[9px] text-slate-400 truncate block">
                    {user.email}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Security Footer */}
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          <span>Enkripsi 256-bit • Akses Terotentikasi & Dilindungi Audit</span>
        </div>
      </div>
    </div>
  );
}
