import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { INITIAL_FACILITY_REPORTS } from "@/lib/data/mock-school-data";
import { z } from "zod";

const querySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  perPage: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  status: z.string().optional(),
  urgency: z.string().optional(),
  sortBy: z.enum(["reportedAt", "urgency", "status"]).default("reportedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

const urgencyOrder: Record<string, number> = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const rawQuery: Record<string, string> = {};
    searchParams.forEach((v, k) => { rawQuery[k] = v; });
    const parsed = querySchema.safeParse(rawQuery);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Parameter tidak valid", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { page, perPage, search, status, urgency, sortBy, sortOrder } = parsed.data;
    let reports = [...INITIAL_FACILITY_REPORTS];

    // Students only see their own reports
    if (user.role === "STUDENT") {
      reports = reports.filter((r) => r.reporterName.includes(user.fullName.split(" ")[0]));
    }

    if (search) {
      const q = search.toLowerCase();
      reports = reports.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.facilityName.toLowerCase().includes(q) ||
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
      if (sortBy === "reportedAt") {
        return sortOrder === "desc"
          ? new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime()
          : new Date(a.reportedAt).getTime() - new Date(b.reportedAt).getTime();
      }
      return 0;
    });

    const total = reports.length;
    const totalPages = Math.ceil(total / perPage);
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
          pending: INITIAL_FACILITY_REPORTS.filter((r) => r.status === "PENDING").length,
          investigating: INITIAL_FACILITY_REPORTS.filter((r) => r.status === "INVESTIGATING").length,
          repaired: INITIAL_FACILITY_REPORTS.filter((r) => r.status === "REPAIRED").length,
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

    const body = await req.json();
    const schema = z.object({
      facilityCode: z.string().min(1),
      facilityName: z.string().min(1),
      title: z.string().min(5, "Judul laporan minimal 5 karakter"),
      description: z.string().min(20, "Deskripsi kerusakan minimal 20 karakter"),
      urgency: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
    });

    const validated = schema.safeParse(body);
    if (!validated.success) {
      return NextResponse.json(
        { success: false, error: "Validasi gagal", details: validated.error.format() },
        { status: 400 }
      );
    }

    const newReport = {
      id: `fr_new_${Date.now()}`,
      ...validated.data,
      reporterName: user.fullName,
      status: "PENDING" as const,
      reportedAt: new Date().toISOString(),
    };

    return NextResponse.json({
      success: true,
      message: "Laporan kerusakan berhasil dikirim dan akan ditinjau oleh staf sarpras.",
      data: newReport,
    }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
