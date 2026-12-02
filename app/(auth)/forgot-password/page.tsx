"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { NeuralBrainOrb } from "@/components/ai/neural-brain-orb";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setIsSubmitted(true);
    }, 600);
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center items-center bg-[#f8fafc] dark:bg-[#09090b] p-4 sm:p-6">
      <div className="absolute top-4 right-4">
        <ThemeToggle showLabel={true} />
      </div>

      <div className="w-full max-w-sm space-y-6 animate-fade-up">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <NeuralBrainOrb size="sm" thinking={isLoading} />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Pemulihan Kata Sandi
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Masukkan email terdaftar untuk menerima tautan reset sandi.
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200/90 bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] dark:border-zinc-800 dark:bg-[#111113]">
          {isSubmitted ? (
            <div className="text-center py-2 space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                Tautan Pemulihan Dikirim
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Instruksi reset kata sandi telah dikirimkan ke{" "}
                <strong className="text-zinc-800 dark:text-zinc-200">{email}</strong>. Silakan periksa kotak masuk Anda.
              </p>
              <div className="pt-2">
                <Link href="/login">
                  <Button variant="outline" size="sm" className="w-full">
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Kembali ke Halaman Masuk</span>
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Email Akun Sekolah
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

              <Button
                type="submit"
                variant="primary"
                isLoading={isLoading}
                className="w-full h-9"
              >
                Kirim Tautan Pemulihan
              </Button>

              <div className="text-center pt-1">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 transition-colors"
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>Kembali ke Halaman Masuk</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
