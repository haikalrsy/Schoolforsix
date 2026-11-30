import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { INITIAL_ACADEMIC_RECORDS } from "@/lib/data/mock-school-data";
import { z } from "zod";

const querySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  perPage: z.coerce.number().min(1).max(100).default(30),
  search: z.string().optional(),
  assessmentType: z.string().optional(),
  className: z.string().optional(),
  subjectName: z.string().optional(),
  sortBy: z.enum(["score", "assessedAt", "studentName"]).default("assessedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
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

    const { page, perPage, search, assessmentType, className, subjectName, sortBy, sortOrder } = parsed.data;
    let records = [...INITIAL_ACADEMIC_RECORDS];

    // Role-scoped: students only see their own records
    if (user.role === "STUDENT") {
      records = records.filter((r) => r.studentId === user.profileId);
    }

    // Parents see only their children's records
    if (user.role === "PARENT") {
      records = [];
    }

    // Teachers see only their assigned subjects
    if (user.role === "TEACHER") {
      const assignedClasses = ["XI-MIPA-2", "X-MIPA-1", "XII-MIPA-1"];
      records = records.filter((r) => assignedClasses.includes(r.className));
    }

    if (search) {
      const q = search.toLowerCase();
      records = records.filter(
        (r) =>
          r.studentName.toLowerCase().includes(q) ||
          r.subjectName.toLowerCase().includes(q) ||
          r.className.toLowerCase().includes(q)
      );
    }
    if (assessmentType) records = records.filter((r) => r.assessmentType === assessmentType);
    if (className) records = records.filter((r) => r.className.toLowerCase().includes(className.toLowerCase()));
    if (subjectName) records = records.filter((r) => r.subjectName.toLowerCase().includes(subjectName.toLowerCase()));

    records.sort((a, b) => {
      if (sortBy === "score") {
        return sortOrder === "desc" ? b.score - a.score : a.score - b.score;
      }
      if (sortBy === "assessedAt") {
        return sortOrder === "desc"
          ? new Date(b.assessedAt).getTime() - new Date(a.assessedAt).getTime()
          : new Date(a.assessedAt).getTime() - new Date(b.assessedAt).getTime();
      }
      if (sortBy === "studentName") {
        const aVal = a.studentName.toLowerCase();
        const bVal = b.studentName.toLowerCase();
        return sortOrder === "asc" ? (aVal < bVal ? -1 : 1) : (aVal > bVal ? -1 : 1);
      }
      return 0;
    });

    const total = records.length;
    const totalPages = Math.ceil(total / perPage);
    const paginated = records.slice((page - 1) * perPage, page * perPage);

    // Aggregate stats
    const scores = records.map((r) => r.score);
    const avg = scores.length ? parseFloat((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)) : 0;
    const highest = scores.length ? Math.max(...scores) : 0;
    const lowest = scores.length ? Math.min(...scores) : 0;
    const passingCount = scores.filter((s) => s >= 75).length;

    return NextResponse.json({
      success: true,
      data: paginated,
      meta: {
        total,
        page,
        perPage,
        totalPages,
        aggregates: { avg, highest, lowest, passingCount, passingRate: scores.length ? parseFloat(((passingCount / scores.length) * 100).toFixed(1)) : 0 },
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
