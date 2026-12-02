"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  FileText, Search, Sparkles, Shield, Database, Upload, CheckCircle2, BookOpen, Lock, Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ReactMarkdown from "react-markdown";

interface DocSummary {
  id: string;
  title: string;
  category: string;
  visibilityRole: string;
  indexingStatus: string;
  fileSize: number;
  chunkCount: number;
  uploadedAt: string;
  preview: string;
}

interface CitationItem {
  id: string;
  documentTitle: string;
  category: string;
  chunkIndex: number;
  content: string;
  score?: number;
}

export default function KnowledgeBasePage() {
  const [docs, setDocs] = useState<DocSummary[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [ragAnswer, setRagAnswer] = useState<string | null>(null);
  const [citations, setCitations] = useState<CitationItem[]>([]);
  const [showUpload, setShowUpload] = useState(false);

  // Upload form state
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<"REGULATION" | "CURRICULUM" | "SOP" | "GENERAL">("REGULATION");
  const [newVisibility, setNewVisibility] = useState<"ALL" | "TEACHER_AND_UP" | "ADMIN_ONLY">("ALL");
  const [newContent, setNewContent] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");

  const loadDocs = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const res = await fetch("/api/v1/knowledge");
      const json = await res.json();
      if (json.success) setDocs(json.data);
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const handleSearch = async (e?: React.FormEvent, customQuery?: string) => {
    if (e) e.preventDefault();
    const q = (customQuery ?? query).trim();
    if (!q) return;
    if (customQuery) setQuery(customQuery);
    setSearching(true);
    setRagAnswer(null);
    setCitations([]);

    try {
      const res = await fetch("/api/v1/knowledge/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      const json = await res.json();
      if (json.success) {
        setRagAnswer(json.data.answer);
        setCitations(json.data.citations || []);
      }
    } finally {
      setSearching(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    setUploadMsg("");
    try {
      const res = await fetch("/api/v1/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          category: newCategory,
          visibilityRole: newVisibility,
          content: newContent,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setUploadMsg(json.message);
        setDocs((prev) => [{ ...json.data, preview: newContent.slice(0, 180) + "..." }, ...prev]);
        setNewTitle("");
        setNewContent("");
        setShowUpload(false);
      } else {
        setUploadMsg(json.error || "Gagal mengunggah dokumen.");
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-800">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Dokumen &amp; Panduan Sekolah
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Cari tata tertib, aturan sekolah, jadwal ujian, atau panduan belajar dengan bahasa sehari-hari.
          </p>
        </div>
        <Button size="sm" onClick={() => setShowUpload(!showUpload)} className="gap-1.5">
          <Upload className="h-3.5 w-3.5" />
          Tambah Dokumen Baru
        </Button>
      </div>

      {uploadMsg && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{uploadMsg}</span>
        </div>
      )}

      {/* Upload Form */}
      {showUpload && (
        <Card className="border-indigo-200 bg-indigo-50/20 dark:bg-zinc-900">
          <CardHeader>
            <CardTitle>Indeks Dokumen Resmi ke Vector Store</CardTitle>
            <CardDescription>Konten akan dipecah menjadi potongan teks (chunking) dan siap dicari secara semantik.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpload} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  placeholder="Judul Dokumen (misal: SOP Ekstrakurikuler 2025)"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                />
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as typeof newCategory)}
                  className="h-9 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <option value="REGULATION">Tata Tertib / Regulasi</option>
                  <option value="CURRICULUM">Kurikulum</option>
                  <option value="SOP">SOP Operasional</option>
                  <option value="GENERAL">Umum</option>
                </select>
                <select
                  value={newVisibility}
                  onChange={(e) => setNewVisibility(e.target.value as typeof newVisibility)}
                  className="h-9 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <option value="ALL">Publik Sekolah (Semua Peran)</option>
                  <option value="TEACHER_AND_UP">Guru & Pimpinan</option>
                  <option value="ADMIN_ONLY">Internal Tata Usaha & Pimpinan</option>
                </select>
              </div>
              <textarea
                rows={4}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Tempelkan isi teks resmi dokumen di sini (minimal 20 karakter)..."
                required
                className="w-full rounded-lg border border-zinc-300 bg-white p-3 text-xs dark:border-zinc-800 dark:bg-zinc-950"
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowUpload(false)}>Batal</Button>
                <Button type="submit" size="sm" isLoading={uploading}>Simpan & Indeks</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Semantic Search Bar */}
      <Card className="border-indigo-200/80 dark:border-indigo-900/50 shadow-xs">
        <CardContent className="p-5 space-y-3">
          <form onSubmit={(e) => handleSearch(e)} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tanya isi dokumen sekolah... (misal: Berapa batas minimal kehadiran untuk mengikuti PAS?)"
                className="pl-9 h-10 text-xs"
              />
            </div>
            <Button type="submit" isLoading={searching} className="h-10 px-4 gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Cari & Jawab
            </Button>
          </form>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <span className="text-zinc-400 py-1">Contoh kueri:</span>
            {[
              "Berapa batas minimal kehadiran untuk PAS?",
              "Berapa nilai KKM standar sekolah?",
              "Apa prosedur jika AC lab komputer bocor?",
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSearch(undefined, q)}
                className="rounded-full bg-zinc-100 hover:bg-indigo-50 hover:text-indigo-700 px-2.5 py-1 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {searching && (
            <div className="flex items-center gap-2 text-xs text-indigo-600 pt-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Mencari potongan vektor yang relevan dan menyusun jawaban...</span>
            </div>
          )}

          {ragAnswer && (
            <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
              <div className="rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 p-4 text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
                <div className="flex items-center gap-1.5 text-indigo-700 dark:text-indigo-400 font-semibold mb-2">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Jawaban Terverifikasi Dokumen</span>
                </div>
                <ReactMarkdown>{ragAnswer}</ReactMarkdown>
              </div>

              {citations.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                    Kutipan Sumber Dokumen ({citations.length} potongan ditemukan)
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {citations.map((c) => (
                      <div key={c.id} className="rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-zinc-800 dark:text-zinc-200 truncate">{c.documentTitle}</span>
                          <Badge variant="indigo" className="text-[10px] shrink-0">
                            Skor {((c.score || 0) * 100).toFixed(0)}%
                          </Badge>
                        </div>
                        <p className="text-[11px] text-zinc-500 line-clamp-3">{c.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Document Registry */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
            <Database className="h-4 w-4 text-indigo-600" />
            Daftar Dokumen Sekolah ({docs.length})
          </h2>
          <div className="flex items-center gap-1 text-[11px] text-zinc-400">
            <Shield className="h-3.5 w-3.5 text-emerald-500" />
            <span>Ditampilkan sesuai peran akun Anda</span>
          </div>
        </div>

        {loadingDocs ? (
          <div className="text-xs text-zinc-400 py-6 text-center">Memuat daftar dokumen...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {docs.map((doc) => (
              <Card key={doc.id} className="border border-zinc-200/80">
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">{doc.title}</h3>
                        <span className="text-[10px] text-zinc-400">
                          Diunggah {doc.uploadedAt} · {(doc.fileSize / 1024).toFixed(1)} KB · {doc.chunkCount} bagian
                        </span>
                      </div>
                    </div>
                    <Badge variant="success" className="text-[10px] shrink-0">
                      {doc.indexingStatus === "COMPLETED" ? "Siap Dicari" : doc.indexingStatus}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-zinc-500 line-clamp-2">{doc.preview}</p>
                  <div className="flex items-center gap-1.5 pt-1">
                    <Badge variant="secondary" className="text-[10px]">
                      {doc.category === "REGULATION"
                        ? "Tata Tertib"
                        : doc.category === "CURRICULUM"
                        ? "Kurikulum"
                        : doc.category === "SOP"
                        ? "Prosedur"
                        : "Umum"}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] gap-1">
                      <Lock className="h-2.5 w-2.5" />
                      {doc.visibilityRole === "ALL"
                        ? "Semua Warga Sekolah"
                        : doc.visibilityRole === "TEACHER_AND_UP"
                        ? "Guru & Pimpinan"
                        : "Khusus Admin & Kepsek"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
