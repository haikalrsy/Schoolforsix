import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getFacilityReports,
  addFacilityReport,
  updateFacilityReportStatus,
  appendAuditLog,
} from "@/lib/data/runtime-store";
import { INITIAL_FACILITIES } from "@/lib/data/mock-school-data";
import { parseJsonBody, extractQueryParams } from "@/lib/validation/http";
import { z } from "zod";

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(120).optional(),
  status: z.enum(["PENDING", "INVESTIGATING", "REPAIRED", "REJECTED"]).optional(),
  urgency: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
  sortBy: z.enum(["reportedAt", "urgency", "status"]).default("reportedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

const createReportSchema = z.object({
  facilityCode: z.string().trim().min(1, "Kode fasilitas wajib diisi").max(40),
  facilityName: z.string().trim().min(1, "Nama fasilitas wajib diisi").max(120),
  title: z.string().trim().min(5, "Judul laporan minimal 5 karakter").max(160),
  description: z.string().trim().min(20, "Deskripsi kerusakan minimal 20 karakter").max(2000),
  urgency: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
});

const patchReportSchema = z.object({
  id: z.string().trim().min(1, "ID laporan wajib diisi"),
  status: z.enum(["PENDING", "INVESTIGATING", "REPAIRED", "REJECTED"]),
  resolutionNotes: z.string().trim().max(500).optional(),
});

const urgencyOrder: Record<string, number> = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    const rawQuery = extractQueryParams(req);
    const parsed = querySchema.safeParse(rawQuery);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Parameter kueri tidak valid", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { page, perPage, search, status, urgency, sortBy, sortOrder } = parsed.data;
    const allReports = await getFacilityReports();
    let reports = [...allReports];

    // Students only see their own reports
    if (user.role === "STUDENT") {
      const firstName = user.fullName.split(" ")[0];
      reports = reports.filter((r) => r.reporterName.includes(firstName));
    }

    if (search) {
      const q = search.toLowerCase();
      reports = reports.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.facilityName.toLowerCase().includes(q) ||
          r.facilityCode.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q)
      );
    }
    if (status) reports = reports.filter((r) => r.status === status);
    if (urgency) reports = reports.filter((r) => r.urgency === urgency);

    reports.sort((a, b) => {
      if (sortBy === "urgency") {
        const diff = (urgencyOrder[b.urgency] || 0) - (urgencyOrder[a.urgency] || 0);
        return sortOrder === "desc" ? diff : -diff;
      }
      if (sortBy === "status") {
        const cmp = a.status.localeCompare(b.status);
        return sortOrder === "desc" ? -cmp : cmp;
      }
      return sortOrder === "desc"
        ? new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime()
        : new Date(a.reportedAt).getTime() - new Date(b.reportedAt).getTime();
    });

    const total = reports.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const paginated = reports.slice((page - 1) * perPage, page * perPage);

    return NextResponse.json({
      success: true,
      data: paginated,
      meta: {
        total,
        page,
        perPage,
        totalPages,
        summary: {
          pending: allReports.filter((r) => r.status === "PENDING").length,
          investigating: allReports.filter((r) => r.status === "INVESTIGATING").length,
          repaired: allReports.filter((r) => r.status === "REPAIRED").length,
          rejected: allReports.filter((r) => r.status === "REJECTED").length,
        },
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    const bodyResult = await parseJsonBody(req);
    if (!bodyResult.ok) return bodyResult.response;

    const validated = createReportSchema.safeParse(bodyResult.data);
    if (!validated.success) {
      return NextResponse.json(
        { success: false, error: "Validasi gagal", details: validated.error.format() },
        { status: 400 }
      );
    }

    // Resolve canonical facility name if known
    const knownFacility = INITIAL_FACILITIES.find(
      (f) => f.code === validated.data.facilityCode
    );

    const newReport = await addFacilityReport({
      id: `fr_${Date.now()}`,
      facilityCode: validated.data.facilityCode,
      facilityName: knownFacility?.name || validated.data.facilityName,
      title: validated.data.title,
      description: validated.data.description,
      urgency: validated.data.urgency,
      reporterName: user.fullName,
      status: "PENDING",
      reportedAt: new Date().toISOString(),
    });

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "FACILITY_REPORT",
      resource: `facility:${newReport.facilityCode}`,
      details: `Laporan baru (${newReport.urgency}): ${newReport.title}`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Laporan kerusakan berhasil dikirim dan disimpan ke antrean sarpras.",
        data: newReport,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    if (!["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "ADMIN_STAFF"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Hanya staf sarpras atau pimpinan yang dapat mengubah status laporan." },
        { status: 403 }
      );
    }

    const bodyResult = await parseJsonBody(req);
    if (!bodyResult.ok) return bodyResult.response;

    const validated = patchReportSchema.safeParse(bodyResult.data);
    if (!validated.success) {
      return NextResponse.json(
        { success: false, error: "Data pembaruan status tidak valid", details: validated.error.format() },
        { status: 400 }
      );
    }

    const updated = await updateFacilityReportStatus(
      validated.data.id,
      validated.data.status,
      validated.data.resolutionNotes
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Laporan fasilitas tidak ditemukan." },
        { status: 404 }
      );
    }

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "FACILITY_UPDATE",
      resource: `facility_report:${updated.id}`,
      details: `Status diperbarui menjadi ${updated.status} untuk ${updated.facilityName}`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json({
      success: true,
      message: `Status laporan berhasil diperbarui menjadi ${updated.status}.`,
      data: updated,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
