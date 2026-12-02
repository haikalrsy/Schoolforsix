import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  canViewDocument,
  chunkText,
  KnowledgeDoc,
} from "@/lib/rag/knowledge-store";
import {
  getKnowledgeDocs,
  addKnowledgeDoc,
  appendAuditLog,
} from "@/lib/data/runtime-store";
import { parseJsonBody } from "@/lib/validation/http";
import { z } from "zod";

const uploadSchema = z.object({
  title: z.string().trim().min(3, "Judul dokumen minimal 3 karakter").max(160),
  category: z.enum(["REGULATION", "CURRICULUM", "SOP", "GENERAL"]),
  visibilityRole: z.enum(["ALL", "TEACHER_AND_UP", "ADMIN_ONLY"]).default("ALL"),
  content: z.string().trim().min(20, "Konten teks dokumen minimal 20 karakter").max(50000),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    const docs = await getKnowledgeDocs();
    const authorizedDocs = docs
      .filter((d) => canViewDocument(d, user.role))
      .map((d) => ({
        id: d.id,
        title: d.title,
        category: d.category,
        visibilityRole: d.visibilityRole,
        indexingStatus: d.indexingStatus,
        fileSize: d.fileSize,
        chunkCount: d.chunkCount,
        uploadedAt: d.uploadedAt,
        preview: d.content.slice(0, 180) + (d.content.length > 180 ? "..." : ""),
      }));

    return NextResponse.json({
      success: true,
      data: authorizedDocs,
      meta: { total: authorizedDocs.length },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memuat dokumen";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    if (!["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "ADMIN_STAFF", "TEACHER"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Anda tidak memiliki izin mengunggah dokumen pengetahuan." },
        { status: 403 }
      );
    }

    const bodyResult = await parseJsonBody(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = uploadSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Validasi dokumen gagal", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const chunks = chunkText(parsed.data.content);
    const newDoc: KnowledgeDoc = {
      id: `doc-${Date.now()}`,
      title: parsed.data.title,
      category: parsed.data.category,
      visibilityRole: parsed.data.visibilityRole,
      indexingStatus: "COMPLETED",
      fileSize: Buffer.byteLength(parsed.data.content, "utf8"),
      chunkCount: chunks.length,
      uploadedAt: new Date().toISOString().split("T")[0],
      content: parsed.data.content,
    };

    await addKnowledgeDoc(newDoc);

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "UPLOAD_DOC",
      resource: `knowledge_documents:${newDoc.id}`,
      details: `Mengindeks "${newDoc.title}" (${newDoc.visibilityRole}, ${chunks.length} chunk)`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json(
      {
        success: true,
        message: `Dokumen "${newDoc.title}" berhasil diindeks menjadi ${chunks.length} potongan vektor.`,
        data: {
          ...newDoc,
          preview: newDoc.content.slice(0, 180) + (newDoc.content.length > 180 ? "..." : ""),
        },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal mengunggah dokumen";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
