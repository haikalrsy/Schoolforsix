import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { INITIAL_STUDENTS, INITIAL_ACADEMIC_RECORDS } from "@/lib/data/mock-school-data";
import { z } from "zod";

const querySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  perPage: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  gradeLevel: z.coerce.number().optional(),
  major: z.enum(["MIPA", "IPS", "BAHASA"]).optional(),
  status: z.string().optional(),
  sortBy: z.enum(["fullName", "nisn", "gradeLevel", "gpa"]).default("fullName"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid atau telah berakhir." }, { status: 401 });
    }

    // Role-based access: students only see themselves
    if (user.role === "STUDENT") {
      const ownData = INITIAL_STUDENTS.find((s) => s.id === user.profileId);
      return NextResponse.json({
        success: true,
        data: ownData ? [ownData] : [],
        meta: { total: ownData ? 1 : 0, page: 1, perPage: 1, totalPages: 1 },
      });
    }

    // Parents only see their linked children
    if (user.role === "PARENT") {
      return NextResponse.json({
        success: true,
        data: [],
        meta: { total: 0, page: 1, perPage: 20, totalPages: 1 },
      });
    }

    const { searchParams } = new URL(req.url);
    const rawQuery: Record<string, string> = {};
    searchParams.forEach((v, k) => { rawQuery[k] = v; });
    const parsed = querySchema.safeParse(rawQuery);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Parameter permintaan tidak valid", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { page, perPage, search, gradeLevel, major, status, sortBy, sortOrder } = parsed.data;

    let students = [...INITIAL_STUDENTS];

    // Teacher scoped to their classes
    if (user.role === "TEACHER") {
      const teacherClasses = ["XI-MIPA-2", "X-MIPA-1", "XII-MIPA-1"];
      students = students.filter((s) => teacherClasses.includes(s.className));
    }

    // Apply filters
    if (search) {
      const q = search.toLowerCase();
      students = students.filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.nisn.includes(q) ||
          s.nis.includes(q) ||
          s.className.toLowerCase().includes(q)
      );
    }
    if (gradeLevel) students = students.filter((s) => s.gradeLevel === gradeLevel);
    if (major) students = students.filter((s) => s.major === major);
    if (status) students = students.filter((s) => s.academicStatus === status);

    // Sort
    students.sort((a, b) => {
      let aVal: string | number = a[sortBy];
      let bVal: string | number = b[sortBy];
      if (typeof aVal === "string") aVal = aVal.toLowerCase();
      if (typeof bVal === "string") bVal = bVal.toLowerCase();
      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    const total = students.length;
    const totalPages = Math.ceil(total / perPage);
    const paginated = students.slice((page - 1) * perPage, page * perPage);

    // Enrich with academic records
    const enriched = paginated.map((s) => {
      const records = INITIAL_ACADEMIC_RECORDS.filter((r) => r.studentId === s.id);
      const avgScore = records.length > 0
        ? parseFloat((records.reduce((sum, r) => sum + r.score, 0) / records.length).toFixed(1))
        : s.gpa;
      return { ...s, avgScore, recordCount: records.length };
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
