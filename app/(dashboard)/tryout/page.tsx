"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award, BookOpen, CheckCircle2, ClipboardCheck, GraduationCap,
  Lock, RotateCcw, Search, Sparkles, TrendingUp, Users, XCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  INDONESIA_PTN_PRODI,
  SNBT_SUBTESTS,
  TKA_SUBTESTS,
  TRYOUT_QUESTIONS,
  TryoutQuestion,
  PtnProdiOption,
  SubtestInfo,
  evaluateTkaScore,
} from "@/lib/data/tryout-data";
import { TryoutAttemptRecord } from "@/lib/data/runtime-store";
import { UserRoleName } from "@/types/rbac";

type TryoutMode = "TKA" | "SNBT";

export default function TryoutLmsPage() {
  const [userRole, setUserRole] = useState<UserRoleName | null>(null);
  const [userName, setUserName] = useState("");
  const [attempts, setAttempts] = useState<TryoutAttemptRecord[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);

  // Student quiz state
  const [studentTab, setStudentTab] = useState<"quiz" | "history">("quiz");
  const [mode, setMode] = useState<TryoutMode>("SNBT");
  const [ptnSearch, setPtnSearch] = useState("");
  const [selectedProdi, setSelectedProdi] = useState<PtnProdiOption | null>(null);
  const [selectedSubtest, setSelectedSubtest] = useState<SubtestInfo | null>(null);
  const [started, setStarted] = useState(false);
  const [activeQuestions, setActiveQuestions] = useState<TryoutQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [questionSource, setQuestionSource] = useState<string>("");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [savingResult, setSavingResult] = useState(false);

  // Monitor filters (Kepsek / Super Admin / Parent / Guru)
  const [monitorSearch, setMonitorSearch] = useState("");
  const [monitorModeFilter, setMonitorModeFilter] = useState<"" | "SNBT" | "TKA">("");

  const loadData = useCallback(async () => {
    setLoadingInit(true);
    try {
      const [meRes, tryRes] = await Promise.all([
        fetch("/api/v1/auth/me"),
        fetch("/api/v1/tryout"),
      ]);
      const meJson = await meRes.json();
      if (meJson?.success && meJson.data?.user) {
        setUserRole(meJson.data.user.role);
        setUserName(meJson.data.user.fullName);
      }
      if (tryRes.ok) {
        const tryJson = await tryRes.json();
        if (tryJson.success) setAttempts(tryJson.data || []);
      }
    } finally {
      setLoadingInit(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const subtestsList = mode === "SNBT" ? SNBT_SUBTESTS : TKA_SUBTESTS;

  const loadQuestionsForSubtest = useCallback(async (sub: SubtestInfo, activeMode: TryoutMode) => {
    setLoadingQuestions(true);
    try {
      const res = await fetch(
        `/api/v1/tryout/questions?mode=${encodeURIComponent(activeMode)}&subtestId=${encodeURIComponent(sub.id)}&limit=10`
      );
      const json = await res.json();
      if (res.ok && json.success && Array.isArray(json.data)) {
        setActiveQuestions(json.data);
        setQuestionSource(json.meta?.source || "");
      } else {
        setActiveQuestions(
          TRYOUT_QUESTIONS.filter((q) => q.mode === activeMode && q.subtestId === sub.id)
        );
        setQuestionSource("builtin_fallback");
      }
    } catch {
      setActiveQuestions(
        TRYOUT_QUESTIONS.filter((q) => q.mode === activeMode && q.subtestId === sub.id)
      );
      setQuestionSource("builtin_fallback");
    } finally {
      setLoadingQuestions(false);
    }
  }, []);

  useEffect(() => {
    if (selectedSubtest) {
      loadQuestionsForSubtest(selectedSubtest, mode);
    } else {
      setActiveQuestions([]);
      setQuestionSource("");
    }
  }, [selectedSubtest, mode, loadQuestionsForSubtest]);

  const filteredPtn = useMemo(() => {
    const q = ptnSearch.trim().toLowerCase();
    if (!q) return INDONESIA_PTN_PRODI;
    return INDONESIA_PTN_PRODI.filter(
      (item) =>
        item.ptn.toLowerCase().includes(q) ||
        item.prodi.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [ptnSearch]);

  const switchMode = (next: TryoutMode) => {
    setMode(next);
    setSelectedSubtest(null);
    setStarted(false);
    setAnswers({});
    setSubmitted(false);
  };

  const resetQuiz = () => {
    setAnswers({});
    setSubmitted(false);
    setStarted(Boolean(selectedSubtest) && (mode === "TKA" || Boolean(selectedProdi)));
    if (selectedSubtest) {
      loadQuestionsForSubtest(selectedSubtest, mode);
    }
  };

  const correctCount = useMemo(() => {
    return activeQuestions.filter((q) => answers[q.id] === q.correctIndex).length;
  }, [activeQuestions, answers]);

  const tkaScore = Math.round((correctCount / Math.max(1, activeQuestions.length)) * 100);
  const snbtScore = Math.round(300 + (correctCount / Math.max(1, activeQuestions.length)) * 600);
  const tkaEval = evaluateTkaScore(tkaScore);

  const matchingPtns = useMemo(() => {
    return INDONESIA_PTN_PRODI.filter((p) => snbtScore >= p.passingScore).sort(
      (a, b) => b.passingScore - a.passingScore
    );
  }, [snbtScore]);

  const allAnswered = activeQuestions.length > 0 && activeQuestions.every((q) => answers[q.id] !== undefined);

  const handleSubmitQuiz = async () => {
    if (!selectedSubtest || !allAnswered) return;
    setSavingResult(true);
    try {
      const finalScore = mode === "TKA" ? tkaScore : snbtScore;
      const categoryLabel =
        mode === "TKA"
          ? tkaEval.category
          : selectedProdi && snbtScore >= selectedProdi.passingScore
          ? "Memenuhi Target"
          : "Di Bawah Target";

      const res = await fetch("/api/v1/tryout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          subtestId: selectedSubtest.id,
          subtestName: selectedSubtest.name,
          score: finalScore,
          correctCount,
          totalQuestions: activeQuestions.length,
          categoryLabel,
          targetPtn: mode === "SNBT" ? selectedProdi?.ptn : undefined,
          targetProdi: mode === "SNBT" ? selectedProdi?.prodi : undefined,
          targetPassingScore: mode === "SNBT" ? selectedProdi?.passingScore : undefined,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setAttempts((prev) => [json.data, ...prev]);
        }
      }
    } finally {
      setSavingResult(false);
      setSubmitted(true);
    }
  };

  // Monitor analytics
  const filteredAttempts = useMemo(() => {
    const q = monitorSearch.trim().toLowerCase();
    return attempts.filter((a) => {
      const matchQ =
        !q ||
        a.studentName.toLowerCase().includes(q) ||
        a.className.toLowerCase().includes(q) ||
        a.subtestName.toLowerCase().includes(q) ||
        (a.targetPtn?.toLowerCase().includes(q) ?? false);
      const matchM = !monitorModeFilter || a.mode === monitorModeFilter;
      return matchQ && matchM;
    });
  }, [attempts, monitorSearch, monitorModeFilter]);

  const snbtAvg = useMemo(() => {
    const list = attempts.filter((a) => a.mode === "SNBT");
    if (!list.length) return 0;
    return Math.round(list.reduce((s, a) => s + a.score, 0) / list.length);
  }, [attempts]);

  const tkaAvg = useMemo(() => {
    const list = attempts.filter((a) => a.mode === "TKA");
    if (!list.length) return 0;
    return Math.round(list.reduce((s, a) => s + a.score, 0) / list.length);
  }, [attempts]);

  const isStudent = userRole === "STUDENT";
  const isParent = userRole === "PARENT";
  const canMonitor = userRole && ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "PARENT", "TEACHER"].includes(userRole);

  if (loadingInit) {
    return <div className="py-12 text-center text-xs text-zinc-400">Memuat LMS Tryout TKA &amp; SNBT...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-800">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            {isStudent
              ? "LMS Tryout TKA & SNBT (Per Subtes)"
              : isParent
              ? "Perkembangan Tryout Putra/Putri Anda"
              : "Pantau Perkembangan & Nilai Tryout Siswa"}
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            {isStudent
              ? "Pilih subtes yang ingin dikerjakan. Untuk SNBT, pilih Prodi & PTN tujuan se-Indonesia terlebih dahulu."
              : isParent
              ? `Menampilkan hasil tryout TKA & SNBT anak Anda secara langsung (${userName}).`
              : "Kepala Sekolah & Admin Utama dapat memantau perkembangan nilai tiap subtes, kategori TKA, dan target PTN siswa."}
          </p>
        </div>

        {isStudent ? (
          <div className="inline-flex rounded-lg border border-zinc-200/80 dark:border-white/10 bg-white/80 dark:bg-zinc-900/70 p-1">
            <button
              type="button"
              onClick={() => setStudentTab("quiz")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                studentTab === "quiz"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400"
              }`}
            >
              Kerjakan Tryout
            </button>
            <button
              type="button"
              onClick={() => setStudentTab("history")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                studentTab === "history"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400"
              }`}
            >
              Riwayat Nilai Saya ({attempts.length})
            </button>
          </div>
        ) : (
          <Badge variant="indigo" className="gap-1.5 w-fit">
            <Lock className="h-3 w-3" />
            Pengerjaan Soal Khusus Akun Siswa
          </Badge>
        )}
      </div>

      {/* ================= STUDENT QUIZ VIEW ================= */}
      {isStudent && studentTab === "quiz" && (
        <div className="space-y-5">
          {/* Mode Switcher */}
          {!started && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => switchMode("SNBT")}
                className={`px-4 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                  mode === "SNBT"
                    ? "border-indigo-600 bg-indigo-50/80 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                    : "border-zinc-200/80 text-zinc-600 dark:border-white/10 dark:text-zinc-400"
                }`}
              >
                Tryout SNBT (5 Subtes + Pilih PTN)
              </button>
              <button
                type="button"
                onClick={() => switchMode("TKA")}
                className={`px-4 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                  mode === "TKA"
                    ? "border-indigo-600 bg-indigo-50/80 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                    : "border-zinc-200/80 text-zinc-600 dark:border-white/10 dark:text-zinc-400"
                }`}
              >
                Tryout TKA Kejuruan (4 Subtes)
              </button>
            </div>
          )}

          {/* SNBT Step 1: Choose PTN & Prodi */}
          {mode === "SNBT" && !started && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-indigo-600" />
                  Langkah 1: Pilih PTN &amp; Program Studi Tujuan (Se-Indonesia)
                </CardTitle>
                <CardDescription>
                  Pilih kampus negeri dan jurusan impianmu terlebih dahulu sebelum memilih subtes SNBT.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
                  <Input
                    value={ptnSearch}
                    onChange={(e) => setPtnSearch(e.target.value)}
                    placeholder="Cari nama PTN (UI, ITB, UGM, UNJ, PNJ, Polimedia...), prodi, atau kota..."
                    className="pl-9 h-9 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto pr-1">
                  {filteredPtn.map((item) => {
                    const isSelected = selectedProdi?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedProdi(item)}
                        className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          isSelected
                            ? "border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 ring-2 ring-indigo-500/20"
                            : "border-zinc-200/80 hover:border-indigo-300 dark:border-white/10"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <Badge variant="secondary" className="text-[10px]">{item.degree}</Badge>
                          <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                            Target {item.passingScore}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-zinc-950 dark:text-zinc-50 mt-1.5">
                          {item.prodi}
                        </div>
                        <div className="text-[11px] text-zinc-500 mt-0.5">{item.ptn}</div>
                        <div className="text-[10px] text-zinc-400 mt-0.5">{item.city} · {item.category}</div>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 2 (or Step 1 for TKA): Choose Subtest */}
          {!started && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-indigo-600" />
                  {mode === "SNBT" ? "Langkah 2: Pilih Subtes SNBT yang Akan Dikerjakan" : "Pilih Subtes TKA Kejuruan"}
                </CardTitle>
                <CardDescription>
                  Setiap subtes dikerjakan terpisah (hingga 10 soal acak dari Bank Soal IndoMMLU &amp; Kejuruan) agar kamu bisa mengukur kemampuan tiap bidang.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {subtestsList.map((sub) => {
                    const isPicked = selectedSubtest?.id === sub.id;
                    const hasIndoMmlu = [
                      "SNBT_LBI",
                      "TKA_DKV",
                      "TKA_BISNIS",
                      "TKA_SEJARAH",
                      "TKA_PPKN",
                      "TKA_SOSIOLOGI",
                      "TKA_GEOGRAFI",
                      "TKA_FISIKA",
                      "TKA_KIMIA",
                      "TKA_BIOLOGI",
                    ].includes(sub.id);
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setSelectedSubtest(sub)}
                        className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer space-y-1.5 ${
                          isPicked
                            ? "border-zinc-900 bg-zinc-900/5 dark:border-zinc-200 dark:bg-white/10 ring-2 ring-zinc-900/10"
                            : "border-zinc-200/80 hover:border-zinc-400 dark:border-white/10"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Badge variant="indigo" className="text-[10px]">{sub.code}</Badge>
                          <span className="text-[10px] text-zinc-400">
                            {hasIndoMmlu ? "IndoMMLU · 10 Soal" : "HOTS · 10 Soal"}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-zinc-950 dark:text-zinc-50">{sub.name}</div>
                        <p className="text-[11px] text-zinc-500 leading-snug">{sub.description}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-zinc-200/70 dark:border-white/10">
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    {mode === "SNBT" && !selectedProdi ? (
                      <span className="text-amber-600">Pilih PTN &amp; Prodi di Langkah 1 terlebih dahulu.</span>
                    ) : !selectedSubtest ? (
                      <span>Pilih salah satu subtes di atas untuk memulai.</span>
                    ) : (
                      <span>
                        Siap mengerjakan subtes <strong className="text-indigo-600">{selectedSubtest.name}</strong>
                        {mode === "SNBT" && selectedProdi ? ` (Target: ${selectedProdi.prodi} — ${selectedProdi.ptn})` : ""}
                      </span>
                    )}
                  </div>
                  <Button
                    size="sm"
                    disabled={!selectedSubtest || (mode === "SNBT" && !selectedProdi)}
                    onClick={() => setStarted(true)}
                    className="gap-1.5"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    Mulai Subtes
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Active Subtest Questions */}
          {started && selectedSubtest && (
            <div className="space-y-4">
              <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/60 dark:border-indigo-500/20 dark:bg-indigo-950/30 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                    {mode} · Subtes {selectedSubtest.name}
                  </span>
                  {mode === "SNBT" && selectedProdi && (
                    <span className="text-zinc-600 dark:text-zinc-400 ml-2">
                      · Target: <strong>{selectedProdi.prodi}</strong> ({selectedProdi.ptn}, Passing {selectedProdi.passingScore})
                    </span>
                  )}
                  {questionSource === "indommlu_neon" && (
                    <Badge variant="secondary" className="ml-2 text-[10px]">Bank Soal IndoMMLU</Badge>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => { setStarted(false); setSubmitted(false); setAnswers({}); }}
                  className="text-zinc-900 dark:text-zinc-100 hover:underline font-medium cursor-pointer"
                >
                  Pilih Subtes Lain
                </button>
              </div>

              {loadingQuestions ? (
                <Card>
                  <CardContent className="p-6 text-center text-xs text-zinc-500">
                    Memuat soal acak dari Bank Soal IndoMMLU (Neon)...
                  </CardContent>
                </Card>
              ) : (
                activeQuestions.map((q, idx) => {
                const chosen = answers[q.id];
                return (
                  <Card key={q.id}>
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="secondary" className="text-[10px]">
                          Soal {idx + 1} · {q.topic}
                        </Badge>
                        {submitted && (
                          chosen === q.correctIndex ? (
                            <Badge variant="success" className="gap-1 text-[10px]">
                              <CheckCircle2 className="h-3 w-3" /> Benar
                            </Badge>
                          ) : (
                            <Badge variant="danger" className="gap-1 text-[10px]">
                              <XCircle className="h-3 w-3" /> Kurang Tepat
                            </Badge>
                          )
                        )}
                      </div>
                      <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 leading-relaxed">
                        {q.question}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, optIdx) => {
                          const isChosen = chosen === optIdx;
                          const isCorrect = q.correctIndex === optIdx;
                          let style =
                            "border-zinc-200/80 hover:border-indigo-300 dark:border-white/10 text-zinc-700 dark:text-zinc-300";
                          if (submitted) {
                            if (isCorrect) style = "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 font-medium";
                            else if (isChosen && !isCorrect) style = "border-rose-400 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-200";
                          } else if (isChosen) {
                            style = "border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 font-medium";
                          }

                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={submitted}
                              onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                              className={`rounded-lg border px-3 py-2 text-left text-xs transition-all cursor-pointer disabled:cursor-default ${style}`}
                            >
                              <span className="font-mono font-semibold mr-2">
                                {String.fromCharCode(65 + optIdx)}.
                              </span>
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {submitted && (
                        <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/50 p-2.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                          <strong className="text-indigo-600 dark:text-indigo-400">Pembahasan: </strong>
                          {q.explanation}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })
              )}

              {!submitted ? (
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    disabled={!allAnswered}
                    isLoading={savingResult}
                    onClick={handleSubmitQuiz}
                    className="gap-1.5"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {allAnswered ? "Selesai & Simpan Nilai" : "Jawab Semua Soal Dulu"}
                  </Button>
                </div>
              ) : (
                <Card className="border-indigo-300 dark:border-indigo-500/40 animate-fade-up">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Award className="h-4 w-4 text-indigo-600" />
                        Hasil Subtes {selectedSubtest.name}
                      </CardTitle>
                      <CardDescription>
                        Jawaban benar: {correctCount} dari {activeQuestions.length} soal · Nilai tersimpan otomatis ke sistem
                      </CardDescription>
                    </div>
                    <Button variant="outline" size="sm" onClick={resetQuiz} className="gap-1.5">
                      <RotateCcw className="h-3.5 w-3.5" /> Ulangi Subtes
                    </Button>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {mode === "TKA" ? (
                      <div className="rounded-xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/70 dark:bg-zinc-800/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <span className="text-xs text-zinc-500">Nilai Tryout TKA ({selectedSubtest.name})</span>
                          <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">{tkaScore} / 100</div>
                          <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">{tkaEval.advice}</p>
                        </div>
                        <Badge variant={tkaEval.badge} className="text-xs px-3 py-1 w-fit shrink-0">
                          Kategori: {tkaEval.category}
                        </Badge>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="rounded-xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/70 dark:bg-zinc-800/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div>
                            <span className="text-xs text-zinc-500">Skor Subtes {selectedSubtest.name} (Skala 200–1000)</span>
                            <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">{snbtScore}</div>
                            {selectedProdi && (
                              <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">
                                {snbtScore >= selectedProdi.passingScore ? (
                                  <>
                                    <strong className="text-emerald-600 dark:text-emerald-400">Berpeluang Lolos!</strong> Skor ({snbtScore}) melampaui target <strong>{selectedProdi.prodi} — {selectedProdi.ptn}</strong> ({selectedProdi.passingScore}).
                                  </>
                                ) : (
                                  <>
                                    <strong className="text-amber-600 dark:text-amber-400">Perlu Tambah {selectedProdi.passingScore - snbtScore} poin lagi</strong> untuk aman masuk <strong>{selectedProdi.prodi} — {selectedProdi.ptn}</strong> ({selectedProdi.passingScore}).
                                  </>
                                )}
                              </p>
                            )}
                          </div>
                          {selectedProdi && (
                            <Badge variant={snbtScore >= selectedProdi.passingScore ? "success" : "warning"} className="shrink-0">
                              {snbtScore >= selectedProdi.passingScore ? "Memenuhi Target" : "Di Bawah Target"}
                            </Badge>
                          )}
                        </div>

                        <div className="space-y-2">
                          <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                            PTN &amp; Prodi Se-Indonesia yang Cocok dengan Skor {snbtScore} ({matchingPtns.length} pilihan):
                          </h3>
                          {matchingPtns.length === 0 ? (
                            <p className="text-xs text-zinc-500">
                              Skor subtes ini belum mencapai ambang minimal PTN di daftar (mulai dari 585). Coba kerjakan ulang subtes!
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                              {matchingPtns.slice(0, 9).map((p) => (
                                <div
                                  key={p.id}
                                  className="rounded-lg border border-emerald-200/70 bg-emerald-50/50 dark:border-emerald-500/20 dark:bg-emerald-950/20 p-2.5 text-xs"
                                >
                                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">{p.prodi} ({p.degree})</div>
                                  <div className="text-[11px] text-zinc-600 dark:text-zinc-400">{p.ptn}</div>
                                  <div className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                                    Aman (Target {p.passingScore})
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================= MONITORING VIEW (Kepsek / Super Admin / Orang Tua / Guru) OR Student History ================= */}
      {((isStudent && studentTab === "history") || (!isStudent && canMonitor)) && (
        <div className="space-y-5">
          {/* Summary Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Card>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <span className="text-xs text-zinc-500">Total Pengerjaan Subtes</span>
                  <div className="text-2xl font-semibold text-zinc-950 dark:text-zinc-50">{attempts.length}</div>
                </div>
                <ClipboardCheck className="h-7 w-7 text-indigo-500/80" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <span className="text-xs text-zinc-500">Rata-rata Skor SNBT</span>
                  <div className="text-2xl font-semibold text-indigo-600 dark:text-indigo-400">{snbtAvg || "—"}</div>
                </div>
                <GraduationCap className="h-7 w-7 text-indigo-500/80" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <span className="text-xs text-zinc-500">Rata-rata Nilai TKA</span>
                  <div className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400">{tkaAvg ? `${tkaAvg}/100` : "—"}</div>
                </div>
                <TrendingUp className="h-7 w-7 text-emerald-500/80" />
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
              <Input
                value={monitorSearch}
                onChange={(e) => setMonitorSearch(e.target.value)}
                placeholder="Cari nama siswa, kelas, subtes, atau PTN tujuan..."
                className="pl-9 h-8.5 text-xs"
              />
            </div>
            <select
              value={monitorModeFilter}
              onChange={(e) => setMonitorModeFilter(e.target.value as "" | "SNBT" | "TKA")}
              className="h-8.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
              <option value="">Semua Jenis (SNBT &amp; TKA)</option>
              <option value="SNBT">SNBT (Skor 200–1000)</option>
              <option value="TKA">TKA (Nilai 0–100)</option>
            </select>
          </div>

          {/* Results Table */}
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Users className="h-4 w-4 text-indigo-600" />
                {isStudent
                  ? "Riwayat Nilai Tryout Per Subtes Saya"
                  : isParent
                  ? "Perkembangan Nilai Tryout Anak Anda"
                  : "Rekap Perkembangan & Nilai Tryout Siswa"}
              </CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-zinc-50/80 dark:bg-zinc-900/60 border-b border-zinc-200/70 dark:border-white/10">
                  <tr>
                    <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase">Siswa</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase">Jenis</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase">Subtes</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase">Target PTN / Prodi</th>
                    <th className="px-4 py-2.5 text-right text-[11px] font-medium text-zinc-500 uppercase">Skor</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-medium text-zinc-500 uppercase">Kategori / Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {filteredAttempts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-zinc-400">
                        Belum ada data tryout yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    filteredAttempts.map((a) => (
                      <tr key={a.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30">
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-zinc-900 dark:text-zinc-100">{a.studentName}</div>
                          <div className="text-[10px] text-zinc-400">{a.className} · {a.major}</div>
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge variant={a.mode === "SNBT" ? "indigo" : "secondary"}>{a.mode}</Badge>
                        </td>
                        <td className="px-4 py-2.5 text-zinc-700 dark:text-zinc-300">
                          {a.subtestName}
                          <div className="text-[10px] text-zinc-400">Benar {a.correctCount}/{a.totalQuestions}</div>
                        </td>
                        <td className="px-4 py-2.5 text-zinc-600 dark:text-zinc-400">
                          {a.targetPtn ? (
                            <>
                              <div className="font-medium text-zinc-800 dark:text-zinc-200">{a.targetProdi}</div>
                              <div className="text-[10px] text-zinc-400">{a.targetPtn} (Target {a.targetPassingScore})</div>
                            </>
                          ) : (
                            <span className="text-zinc-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-indigo-600 dark:text-indigo-400">
                          {a.score}{a.mode === "TKA" ? "/100" : ""}
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge
                            variant={
                              a.categoryLabel.includes("Memenuhi") || a.categoryLabel.includes("Sangat")
                                ? "success"
                                : a.categoryLabel.includes("Baik")
                                ? "indigo"
                                : "warning"
                            }
                          >
                            {a.categoryLabel}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Fallback for ADMIN_STAFF */}
      {!isStudent && !canMonitor && (
        <Card>
          <CardContent className="p-8 text-center text-xs text-zinc-500 space-y-2">
            <Lock className="h-7 w-7 mx-auto text-zinc-400" />
            <div className="font-semibold text-zinc-800 dark:text-zinc-200">
              Menu Tryout Khusus untuk Siswa &amp; Pantauan Akademik
            </div>
            <p>
              Hanya akun <strong>Siswa</strong> yang dapat mengerjakan soal tryout, sedangkan <strong>Kepala Sekolah</strong>, <strong>Admin Utama</strong>, dan <strong>Orang Tua</strong> dapat melihat perkembangan nilainya.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
