import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  INITIAL_FACILITIES,
  INITIAL_FACILITY_REPORTS,
} from "@/lib/data/mock-school-data";
import { z } from "zod";

const querySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  perPage: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  category: z.string().optional(),
  conditionStatus: z.string().optional(),
  sortBy: z.enum(["name", "category", "conditionStatus"]).default("name"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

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

    const { page, perPage, search, category, conditionStatus, sortBy, sortOrder } = parsed.data;
    let facilities = [...INITIAL_FACILITIES];

    if (search) {
      const q = search.toLowerCase();
      facilities = facilities.filter(
        (f) => f.name.toLowerCase().includes(q) || f.code.toLowerCase().includes(q) || f.location.toLowerCase().includes(q)
      );
    }
    if (category) facilities = facilities.filter((f) => f.category === category);
    if (conditionStatus) facilities = facilities.filter((f) => f.conditionStatus === conditionStatus);

    facilities.sort((a, b) => {
      const aVal = (a[sortBy] || "").toLowerCase();
      const bVal = (b[sortBy] || "").toLowerCase();
      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    const total = facilities.length;
    const totalPages = Math.ceil(total / perPage);
    const paginated = facilities.slice((page - 1) * perPage, page * perPage);

    // Enrich with open report count
    const enriched = paginated.map((f) => {
      const openReports = INITIAL_FACILITY_REPORTS.filter(
        (r) => r.facilityCode === f.code && ["PENDING", "INVESTIGATING"].includes(r.status)
      ).length;
      return { ...f, openReportCount: openReports };
    });

    return NextResponse.json({
      success: true,
      data: enriched,
      meta: { total, page, perPage, totalPages },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
