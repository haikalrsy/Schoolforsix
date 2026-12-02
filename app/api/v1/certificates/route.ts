import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import prisma from "@/lib/db/prisma";
import { callGrokAPI } from "@/lib/ai/grok-client";
import { appendAuditLog } from "@/lib/data/runtime-store";
import { DEMO_USERS, PARENT_CHILD_LINKS } from "@/lib/data/mock-school-data";
import { parseJsonBody } from "@/lib/validation/http";
import { z } from "zod";

const createCertSchema = z.object({
  title: z.string().trim().min(3, "Judul sertifikat minimal 3 karakter").max(200),
  imageDataUrl: z.string().min(30, "Gambar sertifikat wajib diunggah").max(4_500_000),
  extractedText: z.string().trim().max(6000).optional().default(""),
  qrCodeData: z.string().trim().max(1000).optional().default(""),
  visualSignals: z
    .object({
      hasBottomInkOrStamp: z.boolean().optional(),
      hasColoredStamp: z.boolean().optional(),
      signatureClusterCount: z.number().optional(),
      stampColorRatio: z.number().optional(),
      width: z.number().optional(),
      height: z.number().optional(),
    })
    .optional(),
});

interface CertificateAiChecks {
  signatureCheck: { status: "VALID" | "WARNING" | "INVALID"; note: string };
  issuerCheck: { status: "VALID" | "WARNING" | "INVALID"; note: string };
  dateCheck: { status: "VALID" | "WARNING" | "INVALID"; note: string };
}

interface CertificateScanResult {
  issuer: string;
  issuedDate: string;
  certificateNumber: string;
  signatureInfo: string;
  verdict: "ASLI_TERVERIFIKASI" | "PERLU_TINJAUAN" | "DIRAGUKAN";
  confidence: number;
  summary: string;
  checks: CertificateAiChecks;
}

function extractIssuerFromText(text: string): string {
  const match = text.match(
    /(?:kementerian|kemendikbud(?:ristek)?|dinas pendidikan|pemerintah|puspresnas|bnsp|lsp|universitas\s+[a-z0-9\s]{2,35}|institut\s+[a-z0-9\s]{2,35}|politeknik\s+[a-z0-9\s]{2,35}|fakultas\s+[a-z0-9\s]{2,40}|himpunan mahasiswa\s+[a-z0-9\s]{2,35}|smk\s*negeri\s*\d*|smkn\s*\d*|kominfo|dicoding|google|microsoft|cisco|oracle|ruangguru|yayasan\s+[a-z0-9\s]{2,30}|pt\.?\s+[a-z0-9\s]{2,30})/i
  );
  if (match) return match[0].trim().slice(0, 120);
  const firstLine = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length >= 4 && l.length <= 90);
  return firstLine || "Instansi tidak terbaca otomatis";
}

function extractDateFromText(text: string): string {
  const isoMatch = text.match(/\b(20\d{2}[-/](?:0?[1-9]|1[0-2])[-/](?:0?[1-9]|[12]\d|3[01]))\b/);
  if (isoMatch) return isoMatch[1];
  const indoMatch = text.match(
    /\b((?:0?[1-9]|[12]\d|3[01])\s+(?:januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|jan|feb|mar|apr|jun|jul|agu|ags|sep|okt|nov|des)\s+20\d{2})\b/i
  );
  if (indoMatch) return indoMatch[1];
  const yearMatch = text.match(/\b(20(?:0[5-9]|1\d|2\d))\b/);
  if (yearMatch) return yearMatch[1];
  return "Tanggal tidak terbaca";
}

function extractNumberFromText(text: string): string {
  const numMatch = text.match(/(?:no\.?|nomor|number|reg\.?|id)\s*[:.]?\s*([A-Z0-9./-]{5,40})/i);
  return numMatch ? numMatch[1].trim() : "";
}

function runHeuristicCertificateScan(input: z.infer<typeof createCertSchema>): CertificateScanResult {
  const text = input.extractedText || "";
  const qr = input.qrCodeData || "";
  const hasInk = Boolean(input.visualSignals?.hasBottomInkOrStamp);

  const issuer = extractIssuerFromText(text);
  const issuedDate = extractDateFromText(text);
  const certificateNumber = extractNumberFromText(text);

  const hasSignatureKeyword = /(ttd|tanda tangan|tte|mengetahui|kepala|direktur|ketua|rektor|dekan|koordinator|panitia|ditandatangani|signed|signature|nip\.?|nim\.?)/i.test(
    text
  );
  const hasQr = qr.length > 0;
  const hasColoredStamp = Boolean(input.visualSignals?.hasColoredStamp);
  const clusterCount = input.visualSignals?.signatureClusterCount ?? 0;

  const signatureParts: string[] = [];
  if (hasQr) signatureParts.push(`QR Code terdeteksi (${qr.slice(0, 60)})`);
  if (hasInk || clusterCount >= 1) {
    signatureParts.push(
      clusterCount >= 2
        ? `${clusterCount} blok tanda tangan pejabat/panitia terdeteksi`
        : "Goresan tanda tangan terdeteksi"
    );
  }
  if (hasColoredStamp) signatureParts.push("Stempel berwarna resmi terdeteksi");
  if (hasSignatureKeyword) signatureParts.push("Jabatan/NIP/NIM penandatangan terbaca");
  const signatureInfo =
    signatureParts.length > 0
      ? signatureParts.join(" + ")
      : "Tanda tangan, stempel, atau QR Code tidak terdeteksi jelas";

  const signatureCheck: CertificateAiChecks["signatureCheck"] =
    hasQr || (hasInk && (hasColoredStamp || clusterCount >= 2 || hasSignatureKeyword))
      ? { status: "VALID", note: signatureInfo }
      : hasInk || hasSignatureKeyword
      ? {
          status: "WARNING",
          note: `${signatureInfo}. Disarankan verifikasi visual ulang oleh admin.`,
        }
      : {
          status: "INVALID",
          note: "Tidak terdeteksi QR Code, goresan tanda tangan, maupun stempel resmi pada gambar.",
        };

  const knownIssuer =
    /(kemendikbud|dinas|pemprov|pemerintah|bnsp|lsp|puspresnas|universitas|fakultas|himpunan mahasiswa|institut|politeknik|smkn|smk negeri|kominfo|google|microsoft|cisco|oracle|dicoding|ruangguru|kementerian|yayasan|pt )/i.test(
      issuer
    );
  const issuerCheck: CertificateAiChecks["issuerCheck"] = knownIssuer
    ? { status: "VALID", note: `Instansi "${issuer}" terdeteksi dari dokumen sebagai lembaga resmi/kredibel.` }
    : issuer !== "Instansi tidak terbaca otomatis"
    ? { status: "WARNING", note: `Instansi terbaca sebagai "${issuer}", perlu konfirmasi admin sekolah.` }
    : { status: "INVALID", note: "Nama instansi penerbit tidak dapat terbaca dari gambar sertifikat." };

  const currentYear = new Date().getFullYear();
  const yearInDate = issuedDate.match(/20\d{2}/)?.[0];
  const isDateValid = Boolean(yearInDate && Number(yearInDate) >= 2005 && Number(yearInDate) <= currentYear);
  const dateCheck: CertificateAiChecks["dateCheck"] = isDateValid
    ? { status: "VALID", note: `Tanggal terbit terbaca (${issuedDate}) dan valid.` }
    : { status: "WARNING", note: `Tanggal terbit (${issuedDate}) belum terbaca jelas atau perlu pengecekan manual.` };

  let score = 30;
  if (signatureCheck.status === "VALID") score += 30;
  else if (signatureCheck.status === "WARNING") score += 15;
  if (issuerCheck.status === "VALID") score += 25;
  else if (issuerCheck.status === "WARNING") score += 12;
  if (dateCheck.status === "VALID") score += 15;
  else if (dateCheck.status === "WARNING") score += 5;
  if (certificateNumber) score += 5;
  score = Math.min(98, score);

  const verdict: "ASLI_TERVERIFIKASI" | "PERLU_TINJAUAN" | "DIRAGUKAN" =
    score >= 78 && signatureCheck.status === "VALID" && issuerCheck.status !== "INVALID"
      ? "ASLI_TERVERIFIKASI"
      : score >= 55
      ? "PERLU_TINJAUAN"
      : "DIRAGUKAN";

  const summary =
    verdict === "ASLI_TERVERIFIKASI"
      ? "AI berhasil memindai dokumen: tanda tangan/QR, instansi penerbit, dan tanggal terbit terdeteksi valid."
      : verdict === "PERLU_TINJAUAN"
      ? "Sebagian elemen sertifikat terbaca oleh AI, namun beberapa detail (stempel/instansi/tanggal) perlu tinjauan admin."
      : "Gambar sertifikat tidak menampilkan unsur pengesahan, instansi, atau tanggal yang memadai sehingga keasliannya diragukan.";

  return {
    issuer,
    issuedDate,
    certificateNumber,
    signatureInfo,
    verdict,
    confidence: score,
    summary,
    checks: { signatureCheck, issuerCheck, dateCheck },
  };
}

async function runAiCertificateScan(input: z.infer<typeof createCertSchema>): Promise<CertificateScanResult> {
  const heuristic = runHeuristicCertificateScan(input);
  try {
    const today = new Date().toISOString().split("T")[0];
    const res = await callGrokAPI({
      messages: [
        {
          role: "system",
          content: `Anda adalah AI Verifikator & Scanner Keaslian Sertifikat (SchoolForSix SMKN 46 Jakarta).
Pengguna hanya memberikan JUDUL sertifikat dan GAMBAR sertifikat. Sistem OCR + QR scanner + deteksi tinta telah mengekstrak teks, QR code, dan sinyal visual dari gambar tersebut.

Tugas Anda:
1. Ekstrak otomatis dari hasil scan gambar:
   - "issuer": nama instansi/lembaga penerbit sertifikat
   - "issuedDate": tanggal terbit yang terbaca (format YYYY-MM-DD jika lengkap, atau teks tanggal apa adanya; jika tidak ada isi "Tidak terbaca")
   - "certificateNumber": nomor sertifikat jika ada, atau ""
   - "signatureInfo": ringkasan temuan tanda tangan/stempel/QR Code dari teks & sinyal visual
2. Evaluasi keaslian berdasarkan 3 pilar:
   - Tanda Tangan, Stempel & QR Code (signatureCheck): PENTING! Jika visualSignals menunjukkan hasBottomInkOrStamp=true, hasColoredStamp=true, atau signatureClusterCount>=1 (ada tanda tangan basah & stempel fisik), maka signatureCheck harus "VALID" meskipun tidak ada QR Code / TTE digital!
   - Kredibilitas Instansi Penerbit (issuerCheck): Universitas, Fakultas, Himpunan Mahasiswa (HIMA), Sekolah, Dinas, Kementerian, BNSP, atau perusahaan/penyelenggara lomba resmi adalah "VALID".
   - Validitas Tanggal Terbit vs hari ini ${today} (dateCheck): jika tanggal terbaca valid dan tidak melebihi ${today}, status "VALID".

Kembalikan JSON valid dengan format persis:
{
  "issuer": "string",
  "issuedDate": "string",
  "certificateNumber": "string",
  "signatureInfo": "string",
  "verdict": "ASLI_TERVERIFIKASI" | "PERLU_TINJAUAN" | "DIRAGUKAN",
  "confidence": number (0-100),
  "summary": "ringkasan 1-2 kalimat bahasa Indonesia",
  "checks": {
    "signatureCheck": { "status": "VALID" | "WARNING" | "INVALID", "note": "penjelasan singkat" },
    "issuerCheck": { "status": "VALID" | "WARNING" | "INVALID", "note": "penjelasan singkat" },
    "dateCheck": { "status": "VALID" | "WARNING" | "INVALID", "note": "penjelasan singkat" }
  }
}`,
        },
        {
          role: "user",
          content: JSON.stringify({
            title: input.title,
            ocrExtractedText: input.extractedText || "(teks OCR kosong / gambar buram)",
            qrCodeDetected: input.qrCodeData || "(tidak ada QR Code terdeteksi)",
            visualSignals: input.visualSignals || {},
          }),
        },
      ],
      responseFormat: { type: "json_object" },
      temperature: 0.1,
      maxTokens: 900,
    });

    const raw = res.choices[0]?.message?.content || "";
    const cleaned = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const parsed = JSON.parse(cleaned);

    if (
      parsed &&
      ["ASLI_TERVERIFIKASI", "PERLU_TINJAUAN", "DIRAGUKAN"].includes(parsed.verdict) &&
      parsed.checks?.signatureCheck &&
      parsed.checks?.issuerCheck &&
      parsed.checks?.dateCheck
    ) {
      return {
        issuer: String(parsed.issuer || heuristic.issuer).slice(0, 180),
        issuedDate: String(parsed.issuedDate || heuristic.issuedDate).slice(0, 32),
        certificateNumber: String(parsed.certificateNumber ?? heuristic.certificateNumber).slice(0, 120),
        signatureInfo: String(parsed.signatureInfo || heuristic.signatureInfo).slice(0, 200),
        verdict: parsed.verdict as "ASLI_TERVERIFIKASI" | "PERLU_TINJAUAN" | "DIRAGUKAN",
        confidence: Math.max(0, Math.min(100, Number(parsed.confidence) || heuristic.confidence)),
        summary: String(parsed.summary || heuristic.summary),
        checks: parsed.checks as CertificateAiChecks,
      };
    }
  } catch {
    // Fallback cleanly to deterministic verification if AI is unavailable
  }
  return heuristic;
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    let whereClause: Record<string, unknown> = { ownerUserId: user.id };
    if (["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "ADMIN_STAFF"].includes(user.role)) {
      whereClause = {};
    } else if (user.role === "TEACHER") {
      whereClause = { OR: [{ ownerUserId: user.id }, { ownerRole: "STUDENT" }] };
    } else if (user.role === "PARENT") {
      const childUserIds = new Set<string>();
      const childNames = new Set<string>();

      const parentProfile = await prisma.parentProfile.findFirst({
        where: /^\d+$/.test(user.id)
          ? { userId: BigInt(user.id) }
          : { user: { email: user.email } },
        include: {
          children: {
            include: {
              student: {
                include: { user: { select: { id: true, fullName: true } } },
              },
            },
          },
        },
      });

      if (parentProfile) {
        for (const link of parentProfile.children) {
          childUserIds.add(link.student.user.id.toString());
          childNames.add(link.student.user.fullName.toLowerCase());
        }
      }

      const demoProfileId = user.profileId || DEMO_USERS.find((u) => u.email.toLowerCase() === user.email.toLowerCase())?.profileId;
      if (demoProfileId && PARENT_CHILD_LINKS[demoProfileId]) {
        for (const studentExtId of PARENT_CHILD_LINKS[demoProfileId]) {
          const demoChild = DEMO_USERS.find((u) => u.profileId === studentExtId);
          if (demoChild) {
            childUserIds.add(demoChild.id);
            childNames.add(demoChild.fullName.toLowerCase());
          }
        }
      }

      if (childUserIds.size > 0 || childNames.size > 0) {
        whereClause = {
          OR: [
            ...(childUserIds.size > 0 ? [{ ownerUserId: { in: Array.from(childUserIds) } }] : []),
            ...(childNames.size > 0
              ? Array.from(childNames).map((name) => ({
                  ownerName: { equals: name, mode: "insensitive" },
                }))
              : []),
          ],
        };
      } else {
        whereClause = { ownerUserId: "__none__" };
      }
    }

    const [rows, studentProfiles, schoolClasses] = await Promise.all([
      prisma.certificate.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
      }),
      prisma.studentProfile.findMany({
        select: {
          userId: true,
          user: { select: { fullName: true } },
          classStudents: {
            select: { class: { select: { name: true } } },
            take: 1,
          },
        },
      }),
      prisma.class.findMany({
        select: { name: true },
        orderBy: { name: "asc" },
      }),
    ]);

    const classByUserId = new Map<string, string>();
    const classByFullName = new Map<string, string>();
    for (const sp of studentProfiles) {
      const clsName = sp.classStudents[0]?.class?.name;
      if (clsName) {
        classByUserId.set(sp.userId.toString(), clsName);
        classByFullName.set(sp.user.fullName.toLowerCase(), clsName);
      }
    }

    const data = rows.map((r) => {
      const studentClass =
        classByUserId.get(r.ownerUserId) ||
        classByFullName.get(r.ownerName.toLowerCase()) ||
        (r.ownerRole === "STUDENT" ? "Belum Ada Kelas" : "Guru / Staf");

      return {
        id: r.id.toString(),
        ownerUserId: r.ownerUserId,
        ownerName: r.ownerName,
        ownerRole: r.ownerRole,
        className: studentClass,
        title: r.title,
        issuer: r.issuer,
        issuedDate: r.issuedDate,
        certificateNumber: r.certificateNumber || "",
        signatureInfo: r.signatureInfo,
        documentText: r.documentText || "",
        imageDataUrl: r.imageDataUrl || undefined,
        aiVerdict: r.aiVerdict,
        aiConfidence: r.aiConfidence,
        aiSummary: r.aiSummary,
        aiChecks: r.aiChecks as unknown as CertificateAiChecks,
        createdAt: r.createdAt.toISOString(),
      };
    });

    return NextResponse.json({
      success: true,
      data,
      classes: schoolClasses.map((c) => c.name),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memuat sertifikat";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    if (!["TEACHER", "STUDENT"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Hanya Guru dan Siswa yang dapat mengunggah sertifikat." },
        { status: 403 }
      );
    }

    const bodyResult = await parseJsonBody(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = createCertSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Data sertifikat tidak valid", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const scan = await runAiCertificateScan(d);
    const school = await prisma.school.findFirst({ select: { id: true } });

    const created = await prisma.certificate.create({
      data: {
        schoolId: school?.id ?? BigInt(1),
        ownerUserId: user.id,
        ownerName: user.fullName,
        ownerRole: user.role,
        title: d.title,
        issuer: scan.issuer,
        issuedDate: scan.issuedDate,
        certificateNumber: scan.certificateNumber || null,
        signatureInfo: scan.signatureInfo,
        documentText: d.extractedText || null,
        imageDataUrl: d.imageDataUrl,
        aiVerdict: scan.verdict,
        aiConfidence: scan.confidence,
        aiSummary: scan.summary,
        aiChecks: scan.checks as unknown as object,
      },
    });

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "UPLOAD_DOC",
      resource: `certificate:${created.id.toString()}`,
      details: `Unggah & Scan AI sertifikat "${d.title}" (${scan.verdict}, ${scan.confidence}%)`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    let ownerClassName = user.role === "STUDENT" ? "Belum Ada Kelas" : "Guru / Staf";
    if (user.role === "STUDENT") {
      const sp = await prisma.studentProfile.findFirst({
        where: /^\d+$/.test(user.id)
          ? { userId: BigInt(user.id) }
          : { user: { fullName: user.fullName } },
        select: { classStudents: { select: { class: { select: { name: true } } }, take: 1 } },
      });
      if (sp?.classStudents[0]?.class?.name) {
        ownerClassName = sp.classStudents[0].class.name;
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: "Sertifikat berhasil disimpan dan dipindai AI.",
        data: {
          id: created.id.toString(),
          ownerUserId: created.ownerUserId,
          ownerName: created.ownerName,
          ownerRole: created.ownerRole,
          className: ownerClassName,
          title: created.title,
          issuer: created.issuer,
          issuedDate: created.issuedDate,
          certificateNumber: created.certificateNumber || "",
          signatureInfo: created.signatureInfo,
          documentText: created.documentText || "",
          imageDataUrl: created.imageDataUrl || undefined,
          aiVerdict: created.aiVerdict,
          aiConfidence: created.aiConfidence,
          aiSummary: created.aiSummary,
          aiChecks: created.aiChecks as unknown as CertificateAiChecks,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan sertifikat";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }
    const id = req.nextUrl.searchParams.get("id")?.trim();
    if (!id || !/^\d+$/.test(id)) {
      return NextResponse.json({ success: false, error: "ID sertifikat tidak valid." }, { status: 400 });
    }
    const existing = await prisma.certificate.findUnique({ where: { id: BigInt(id) } });
    if (!existing) {
      return NextResponse.json({ success: false, error: "Sertifikat tidak ditemukan." }, { status: 404 });
    }
    if (existing.ownerUserId !== user.id && user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ success: false, error: "Anda tidak berhak menghapus sertifikat ini." }, { status: 403 });
    }
    await prisma.certificate.delete({ where: { id: existing.id } });
    return NextResponse.json({ success: true, message: "Sertifikat berhasil dihapus." });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menghapus sertifikat";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
