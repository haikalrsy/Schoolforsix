import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getTeachers } from "@/lib/data/runtime-store";
import { extractQueryParams } from "@/lib/validation/http";
import { z } from "zod";

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(120).optional(),
  specialization: z.string().max(80).optional(),
  employmentStatus: z.string().max(40).optional(),
  sortBy: z.enum(["fullName", "nip", "specialization"]).default("fullName"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    const allTeachers = await getTeachers();

    // Students and Parents see teacher directory with NIP & phone masked
    if (user.role === "STUDENT" || user.role === "PARENT") {
      return NextResponse.json({
        success: true,
        data: allTeachers.map((t) => ({
          id: t.id,
          nip: "—",
          fullName: t.fullName,
          gender: t.gender,
          specialization: t.specialization,
          employmentStatus: t.employmentStatus,
          assignedClasses: t.assignedClasses,
          email: t.email,
          phone: "—",
        })),
        meta: { total: allTeachers.length, page: 1, perPage: 50, totalPages: 1 },
      });
    }

    const parsed = querySchema.safeParse(extractQueryParams(req));

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Parameter tidak valid", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { page, perPage, search, specialization, employmentStatus, sortBy, sortOrder } = parsed.data;
    let teachers = [...allTeachers];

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
