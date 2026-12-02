import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { runStudentSegmentation } from "@/lib/ml/student-clustering";
import { getStudents, appendAuditLog } from "@/lib/data/runtime-store";
import { extractQueryParams } from "@/lib/validation/http";
import { z } from "zod";

const clusterQuerySchema = z.object({
  k: z.coerce.number().int().min(2).max(5).default(3),
});

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    if (!["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Akses ditolak. Segmentasi akademik hanya untuk Pimpinan & Guru." },
        { status: 403 }
      );
    }

    const parsed = clusterQuerySchema.safeParse(extractQueryParams(req));
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Parameter klaster (k) harus antara 2 hingga 5." },
        { status: 400 }
      );
    }

    const result = runStudentSegmentation(await getStudents(), parsed.data.k);

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "ML_RUN",
      resource: `model:student_kmeans_k${parsed.data.k}`,
      details: `Segmentasi ${result.totalAnalyzed} siswa menjadi ${result.clusters.length} klaster`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menjalankan segmentasi siswa";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
