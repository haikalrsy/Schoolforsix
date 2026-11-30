import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { INITIAL_TEACHERS } from "@/lib/data/mock-school-data";
import { z } from "zod";

const querySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  perPage: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  specialization: z.string().optional(),
  employmentStatus: z.string().optional(),
  sortBy: z.enum(["fullName", "nip", "specialization"]).default("fullName"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    // Students and Parents see limited teacher info
    if (user.role === "STUDENT" || user.role === "PARENT") {
      return NextResponse.json({
        success: true,
        data: INITIAL_TEACHERS.map((t) => ({
          id: t.id,
          fullName: t.fullName,
          specialization: t.specialization,
          assignedClasses: t.assignedClasses,
        })),
        meta: { total: INITIAL_TEACHERS.length, page: 1, perPage: 50, totalPages: 1 },
      });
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

    const { page, perPage, search, specialization, employmentStatus, sortBy, sortOrder } = parsed.data;
    let teachers = [...INITIAL_TEACHERS];

    if (search) {
      const q = search.toLowerCase();
      teachers = teachers.filter(
        (t) =>
          t.fullName.toLowerCase().includes(q) ||
          t.nip.toLowerCase().includes(q) ||
          t.specialization.toLowerCase().includes(q)
      );
    }
    if (specialization) {
      teachers = teachers.filter((t) => t.specialization.toLowerCase().includes(specialization.toLowerCase()));
    }
    if (employmentStatus) {
      teachers = teachers.filter((t) => t.employmentStatus.toLowerCase().includes(employmentStatus.toLowerCase()));
    }

    teachers.sort((a, b) => {
      const aVal = (a[sortBy] || "").toLowerCase();
      const bVal = (b[sortBy] || "").toLowerCase();
      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    const total = teachers.length;
    const totalPages = Math.ceil(total / perPage);
    const paginated = teachers.slice((page - 1) * perPage, page * perPage);

    return NextResponse.json({
      success: true,
      data: paginated,
      meta: { total, page, perPage, totalPages },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
