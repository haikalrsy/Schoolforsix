"use client";

import React, { useCallback, useEffect, useState } from "react";
import jsQR from "jsqr";
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Upload,
  ShieldCheck,
  Building2,
  Calendar,
  PenTool,
  Trash2,
  Sparkles,
  ScanLine,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserRoleName } from "@/types/rbac";

interface CheckDetail {
  status: "VALID" | "WARNING" | "INVALID";
  note: string;
}

interface CertificateItem {
  id: string;
  ownerUserId: string;
  ownerName: string;
  ownerRole: string;
  className?: string;
  title: string;
  issuer: string;
  issuedDate: string;
  certificateNumber: string;
  signatureInfo: string;
  documentText: string;
  imageDataUrl?: string;
  aiVerdict: "ASLI_TERVERIFIKASI" | "PERLU_TINJAUAN" | "DIRAGUKAN";
  aiConfidence: number;
  aiSummary: string;
  aiChecks: {
    signatureCheck: CheckDetail;
    issuerCheck: CheckDetail;
    dateCheck: CheckDetail;
  };
  createdAt: string;
}

function StatusIcon({ status }: { status: CheckDetail["status"] }) {
  if (status === "VALID") return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />;
  if (status === "WARNING") return <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />;
  return <XCircle className="h-3.5 w-3.5 text-rose-600 shrink-0" />;
}

function scanQrInRegion(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  upscale = 2
): string {
  const cw = Math.max(1, Math.round(sw * upscale));
  const ch = Math.max(1, Math.round(sh * upscale));
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
  const imgData = ctx.getImageData(0, 0, cw, ch);
  const found = jsQR(imgData.data, cw, ch, { inversionAttempts: "attemptBoth" });
  return found?.data || "";
}

function buildPreprocessedDataUrl(img: HTMLImageElement, invert: boolean): string {
  const targetWidth = Math.min(2000, Math.max(1400, img.width * 2));
  const scale = targetWidth / Math.max(1, img.width);
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);

  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    // Luminance + contrast stretch
    let gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (invert) gray = 255 - gray;
    // Boost contrast around midpoint
    const boosted = Math.max(0, Math.min(255, (gray - 128) * 1.45 + 128));
    d[i] = boosted;
    d[i + 1] = boosted;
    d[i + 2] = boosted;
  }
  ctx.putImageData(imgData, 0, 0);
  return c.toDataURL("image/png");
}

async function analyzeCertificateImage(
  dataUrl: string,
  onProgress: (msg: string) => void
): Promise<{
  extractedText: string;
  qrCodeData: string;
  visualSignals: {
    hasBottomInkOrStamp: boolean;
    hasColoredStamp: boolean;
    signatureClusterCount: number;
    stampColorRatio: number;
    width: number;
    height: number;
  };
}> {
  onProgress("Memindai QR Code & area tanda tangan/stempel...");
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Gagal membaca gambar sertifikat."));
    el.src = dataUrl;
  });

  const maxSide = 1400;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  let qrCodeData = "";
  let hasBottomInkOrStamp = false;
  let hasColoredStamp = false;
  let signatureClusterCount = 0;
  let stampColorRatio = 0;

  if (ctx) {
    ctx.drawImage(img, 0, 0, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);

    // 1. Full image QR scan
    const qrFull = jsQR(imageData.data, width, height, { inversionAttempts: "attemptBoth" });
    if (qrFull?.data) {
      qrCodeData = qrFull.data;
    } else {
      // 2. Multi-region zoomed QR scan (especially bottom signature strip)
      const iw = img.width;
      const ih = img.height;
      const regions: Array<[number, number, number, number]> = [
        [Math.floor(iw * 0.25), Math.floor(ih * 0.55), Math.floor(iw * 0.5), Math.floor(ih * 0.45)],
        [0, Math.floor(ih * 0.55), Math.floor(iw * 0.5), Math.floor(ih * 0.45)],
        [Math.floor(iw * 0.5), Math.floor(ih * 0.55), Math.floor(iw * 0.5), Math.floor(ih * 0.45)],
        [Math.floor(iw * 0.35), Math.floor(ih * 0.65), Math.floor(iw * 0.3), Math.floor(ih * 0.35)],
      ];
      for (const [rx, ry, rw, rh] of regions) {
        const found = scanQrInRegion(img, rx, ry, rw, rh, 2.5);
        if (found) {
          qrCodeData = found;
          break;
        }
      }
    }

    // 3. Inspect bottom 38% across 5 horizontal zones for signatures & stamps
    const startY = Math.floor(height * 0.62);
    let inkPixels = 0;
    let stampPixels = 0;
    let totalSampled = 0;
    const zoneInk = [0, 0, 0, 0, 0];
    const zoneTotal = [0, 0, 0, 0, 0];
    const data = imageData.data;

    for (let y = startY; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const zone = Math.min(4, Math.floor((x / width) * 5));
        zoneTotal[zone]++;

        const isDarkInk = r < 105 && g < 105 && b < 115;
        const isStampColor =
          (b > r + 22 && b > g + 12) || // blue/purple stamp
          (r > g + 30 && r > b + 30);   // red stamp
        if (isStampColor) stampPixels++;
        if (isDarkInk || isStampColor) {
          inkPixels++;
          zoneInk[zone]++;
        }
        totalSampled++;
      }
    }

    stampColorRatio = totalSampled > 0 ? Number((inkPixels / totalSampled).toFixed(4)) : 0;
    hasColoredStamp = totalSampled > 0 && stampPixels / totalSampled >= 0.002;
    signatureClusterCount = zoneInk.filter((cnt, i) => zoneTotal[i] > 0 && cnt / zoneTotal[i] >= 0.015).length;
    hasBottomInkOrStamp = stampColorRatio >= 0.008 || signatureClusterCount >= 1 || hasColoredStamp;
  }

  onProgress("Membaca teks sertifikat (OCR 2-lapis untuk teks gelap & terang)...");
  let extractedText = "";
  try {
    const Tesseract = (await import("tesseract.js")).default;
    const normalUrl = buildPreprocessedDataUrl(img, false) || dataUrl;
    const invertedUrl = buildPreprocessedDataUrl(img, true);

    const resNormal = await Tesseract.recognize(normalUrl, "ind+eng", {
      logger: (m: { status?: string; progress?: number }) => {
        if (m.status === "recognizing text" && typeof m.progress === "number") {
          onProgress(`Memindai teks sertifikat (Lapis 1)... ${Math.round(m.progress * 100)}%`);
        }
      },
    });
    const text1 = resNormal.data?.text?.trim() || "";

    let text2 = "";
    if (invertedUrl) {
      const resInv = await Tesseract.recognize(invertedUrl, "ind+eng", {
        logger: (m: { status?: string; progress?: number }) => {
          if (m.status === "recognizing text" && typeof m.progress === "number") {
            onProgress(`Memindai teks latar gelap (Lapis 2)... ${Math.round(m.progress * 100)}%`);
          }
        },
      });
      text2 = resInv.data?.text?.trim() || "";
    }

    extractedText = [text1, text2].filter(Boolean).join("\n---\n").slice(0, 5800);
  } catch {
    extractedText = "";
  }

  return {
    extractedText,
    qrCodeData,
    visualSignals: {
      hasBottomInkOrStamp,
      hasColoredStamp,
      signatureClusterCount,
      stampColorRatio,
      width,
      height,
    },
  };
}

export default function CertificatesPage() {
  const [userRole, setUserRole] = useState<UserRoleName | null>(null);
  const [userId, setUserId] = useState<string>("");
  const [items, setItems] = useState<CertificateItem[]>([]);
  const [classes, setClasses] = useState<string[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [scanStatus, setScanStatus] = useState<string>("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Form state — cukup judul dan file gambar sertifikat saja
  const [title, setTitle] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [fileName, setFileName] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, certRes] = await Promise.all([
        fetch("/api/v1/auth/me"),
        fetch("/api/v1/certificates"),
      ]);
      const meJson = await meRes.json();
      if (meJson?.success && meJson.data?.user) {
        setUserRole(meJson.data.user.role);
        setUserId(meJson.data.user.id);
      }
      if (certRes.ok) {
        const certJson = await certRes.json();
        if (certJson.success) {
          setItems(certJson.data || []);
          setClasses(certJson.classes || []);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3_145_728) {
      setFeedback({ type: "err", text: "Ukuran gambar maksimal 3 MB agar cepat diproses." });
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageDataUrl) {
      setFeedback({ type: "err", text: "Silakan unggah foto/scan gambar sertifikat terlebih dahulu." });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const scanned = await analyzeCertificateImage(imageDataUrl, setScanStatus);
      setScanStatus("Menganalisis keaslian dokumen dengan AI (Tanda Tangan, Instansi, Tanggal)...");

      const res = await fetch("/api/v1/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          imageDataUrl,
          extractedText: scanned.extractedText,
          qrCodeData: scanned.qrCodeData,
          visualSignals: scanned.visualSignals,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: "err", text: json.error || "Gagal memindai sertifikat." });
      } else {
        setItems((prev) => [json.data, ...prev]);
        setFeedback({
          type: "ok",
          text: `Sertifikat "${json.data.title}" selesai dipindai AI: ${json.data.aiVerdict.replace(/_/g, " ")} (${json.data.aiConfidence}%).`,
        });
        setTitle("");
        setImageDataUrl(undefined);
        setFileName("");
      }
    } catch {
      setFeedback({ type: "err", text: "Terjadi gangguan saat memindai sertifikat." });
    } finally {
      setSubmitting(false);
      setScanStatus("");
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/v1/certificates?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const canUpload = userRole === "TEACHER" || userRole === "STUDENT";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200/70 pb-5 dark:border-white/10">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
            <Award className="h-5 w-5 text-zinc-800 dark:text-zinc-200" />
            Portofolio &amp; Scan Keaslian Sertifikat (AI)
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5 dark:text-zinc-400">
            Guru dan siswa dapat mengunggah sertifikat prestasi/pelatihan untuk dicek keasliannya oleh AI (Tanda Tangan, Instansi, dan Tanggal).
          </p>
        </div>
        <Badge variant="secondary" className="gap-1 w-fit">
          <ShieldCheck className="h-3.5 w-3.5" />
          3-Pilar Verifikasi AI
        </Badge>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50/80 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200"
              : "border-rose-200 bg-rose-50/80 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        {/* Form Upload & Scan AI */}
        {canUpload && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Upload className="h-4 w-4 text-zinc-700 dark:text-zinc-300" />
                Tambah &amp; Scan Sertifikat Saya
              </CardTitle>
              <CardDescription>
                Cukup isi judul dan unggah foto sertifikat — AI otomatis memindai tanda tangan, QR code, instansi, dan tanggal terbit.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Judul Sertifikat
                  </label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: Juara 1 LKS Web Technologies / Pelatihan Kurikulum"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Upload Foto / Scan Sertifikat
                  </label>
                  <label className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white/50 dark:bg-zinc-900/40 px-4 py-5 text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer hover:border-zinc-500 transition-colors text-center">
                    <ScanLine className="h-5 w-5 text-zinc-500" />
                    <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate max-w-full">
                      {fileName || "Klik untuk pilih gambar sertifikat (PNG / JPG, maks 3 MB)"}
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      AI akan membaca teks, QR code, tanda tangan &amp; stempel secara otomatis
                    </span>
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                  {imageDataUrl && (
                    <img
                      src={imageDataUrl}
                      alt="Preview sertifikat"
                      className="mt-2 h-36 w-full object-contain rounded-lg border border-zinc-200/80 bg-white/70 p-1.5"
                    />
                  )}
                </div>

                {scanStatus && (
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50/80 px-3 py-2 text-[11px] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300 flex items-center gap-2">
                    <ScanLine className="h-3.5 w-3.5 animate-pulse shrink-0" />
                    <span>{scanStatus}</span>
                  </div>
                )}

                <Button type="submit" isLoading={submitting} className="w-full gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Scan &amp; Simpan Sertifikat
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* List Hasil Scan Sertifikat */}
        <div className={`${canUpload ? "lg:col-span-3" : "lg:col-span-5"} space-y-3`}>
          {(() => {
            const isStaffViewer = userRole !== null && ["TEACHER", "SCHOOL_PRINCIPAL", "SUPER_ADMIN", "ADMIN_STAFF"].includes(userRole);
            const filteredItems = items.filter((cert) => {
              if (!isStaffViewer || selectedClass === "ALL") return true;
              if (selectedClass === "MINE") return cert.ownerUserId === userId;
              return (cert.className || "Umum") === selectedClass;
            });

            const availableClasses = Array.from(
              new Set([
                ...classes,
                ...items.map((i) => i.className).filter((c): c is string => Boolean(c)),
              ])
            );

            return (
              <>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Riwayat Sertifikat &amp; Hasil Scan AI ({filteredItems.length})
                    </h2>
                  </div>

                  {isStaffViewer && (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedClass("ALL")}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                          selectedClass === "ALL"
                            ? "bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900"
                            : "bg-white/70 text-zinc-600 border-zinc-200 hover:border-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-300 dark:border-zinc-800"
                        }`}
                      >
                        Semua ({items.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedClass("MINE")}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                          selectedClass === "MINE"
                            ? "bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900"
                            : "bg-white/70 text-zinc-600 border-zinc-200 hover:border-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-300 dark:border-zinc-800"
                        }`}
                      >
                        Milik Saya ({items.filter((i) => i.ownerUserId === userId).length})
                      </button>
                      {availableClasses.map((cls) => {
                        const count = items.filter((i) => (i.className || "Umum") === cls).length;
                        return (
                          <button
                            key={cls}
                            type="button"
                            onClick={() => setSelectedClass(cls)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                              selectedClass === cls
                                ? "bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900"
                                : "bg-white/70 text-zinc-600 border-zinc-200 hover:border-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-300 dark:border-zinc-800"
                            }`}
                          >
                            {cls} ({count})
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {loading ? (
                  <Card>
                    <CardContent className="p-6 text-center text-xs text-zinc-400">
                      Memuat daftar sertifikat...
                    </CardContent>
                  </Card>
                ) : filteredItems.length === 0 ? (
                  <Card>
                    <CardContent className="p-8 text-center space-y-2">
                      <Award className="h-8 w-8 mx-auto text-zinc-300" />
                      <p className="text-xs text-zinc-500">
                        {items.length === 0
                          ? canUpload
                            ? "Belum ada sertifikat yang diunggah. Tambahkan sertifikat di form sebelah kiri untuk dipindai keasliannya oleh AI."
                            : "Belum ada sertifikat yang tersedia untuk ditampilkan."
                          : "Belum ada sertifikat untuk filter kelas yang dipilih."}
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  filteredItems.map((cert) => (
              <Card key={cert.id} className="overflow-hidden">
                <CardContent className="p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">{cert.title}</h3>
                        <Badge
                          variant={
                            cert.aiVerdict === "ASLI_TERVERIFIKASI"
                              ? "success"
                              : cert.aiVerdict === "PERLU_TINJAUAN"
                              ? "warning"
                              : "danger"
                          }
                        >
                          {cert.aiVerdict === "ASLI_TERVERIFIKASI"
                            ? `Asli & Terverifikasi (${cert.aiConfidence}%)`
                            : cert.aiVerdict === "PERLU_TINJAUAN"
                            ? `Perlu Tinjauan (${cert.aiConfidence}%)`
                            : `Diragukan (${cert.aiConfidence}%)`}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        Pemilik: <strong>{cert.ownerName}</strong> ({cert.ownerRole === "TEACHER" ? "Guru" : cert.ownerRole === "STUDENT" ? "Siswa" : cert.ownerRole})
                        {cert.className ? ` · Kelas: ${cert.className}` : ""}
                        {cert.certificateNumber ? ` · No: ${cert.certificateNumber}` : ""}
                      </p>
                    </div>
                    {(cert.ownerUserId === userId || userRole === "SUPER_ADMIN") && (
                      <button
                        type="button"
                        onClick={() => handleDelete(cert.id)}
                        className="p-1.5 rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-rose-600 dark:hover:bg-zinc-800 cursor-pointer"
                        title="Hapus sertifikat"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {cert.imageDataUrl && (
                    <img
                      src={cert.imageDataUrl}
                      alt={cert.title}
                      className="h-36 w-full object-contain rounded-lg border border-zinc-200/70 bg-white/70 p-1"
                    />
                  )}

                  {/* 3-Pillar AI Verification Breakdown */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <div className="rounded-lg border border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-zinc-900/50 p-2.5 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 font-medium text-zinc-700 dark:text-zinc-300 text-[11px]">
                          <PenTool className="h-3 w-3" /> Tanda Tangan
                        </span>
                        <StatusIcon status={cert.aiChecks.signatureCheck.status} />
                      </div>
                      <p className="text-[11px] text-zinc-500 leading-snug">{cert.aiChecks.signatureCheck.note}</p>
                    </div>

                    <div className="rounded-lg border border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-zinc-900/50 p-2.5 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 font-medium text-zinc-700 dark:text-zinc-300 text-[11px]">
                          <Building2 className="h-3 w-3" /> Instansi
                        </span>
                        <StatusIcon status={cert.aiChecks.issuerCheck.status} />
                      </div>
                      <p className="text-[11px] text-zinc-500 leading-snug">{cert.aiChecks.issuerCheck.note}</p>
                    </div>

                    <div className="rounded-lg border border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-zinc-900/50 p-2.5 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 font-medium text-zinc-700 dark:text-zinc-300 text-[11px]">
                          <Calendar className="h-3 w-3" /> Tanggal
                        </span>
                        <StatusIcon status={cert.aiChecks.dateCheck.status} />
                      </div>
                      <p className="text-[11px] text-zinc-500 leading-snug">{cert.aiChecks.dateCheck.note}</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-zinc-600 dark:text-zinc-300 bg-zinc-50/80 dark:bg-zinc-800/50 rounded-lg px-3 py-2">
                    <strong>Kesimpulan AI:</strong> {cert.aiSummary}
                  </p>
                </CardContent>
              </Card>
                  ))
                )}
              </>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
