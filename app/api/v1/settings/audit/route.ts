import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getAuditLogs, AuditActionType } from "@/lib/data/runtime-store";
import { extractQueryParams } from "@/lib/validation/http";
import { z } from "zod";

const auditQuerySchema = z.object({
  search: z.string().max(120).optional(),
  action: z
    .enum([
      "LOGIN",
      "LOGOUT",
      "AI_PROMPT",
      "RAG_SEARCH",
      "UPLOAD_DOC",
      "FACILITY_REPORT",
      "FACILITY_UPDATE",
      "ML_RUN",
      "EXPORT",
    ])
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    if (!["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "ADMIN_STAFF"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Akses ditolak. Hanya administrator dan pimpinan yang dapat melihat log audit." },
        { status: 403 }
      );
    }

    const parsed = auditQuerySchema.safeParse(extractQueryParams(req));
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Parameter kueri audit tidak valid", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { search, action, limit } = parsed.data;
    const allLogs = await getAuditLogs();
    let logs = [...allLogs];

    if (search) {
      const q = search.toLowerCase();
      logs = logs.filter(
        (entry) =>
          entry.actor.toLowerCase().includes(q) ||
          entry.resource.toLowerCase().includes(q) ||
          entry.details.toLowerCase().includes(q) ||
          entry.role.toLowerCase().includes(q)
      );
    }

    if (action) {
      logs = logs.filter((entry) => entry.action === (action as AuditActionType));
    }

    return NextResponse.json({
      success: true,
      data: logs.slice(0, limit),
      meta: {
        total: logs.length,
        totalAll: allLogs.length,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memuat log audit";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
