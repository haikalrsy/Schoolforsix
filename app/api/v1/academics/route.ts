import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  INITIAL_TEACHERS,
  PARENT_CHILD_LINKS,
} from "@/lib/data/mock-school-data";
import {
  getAcademicRecords,
  addAcademicRecord,
  updateAcademicRecord,
  deleteAcademicRecord,
  getStudents,
  computeLetterGrade,
  appendAuditLog,
} from "@/lib/data/runtime-store";
import { extractQueryParams, parseJsonBody } from "@/lib/validation/http";
import { z } from "zod";

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(30),
  search: z.string().max(120).optional(),
  assessmentType: z.enum(["UH1", "UH2", "PTS", "PAS", "TKA"]).optional(),
  className: z.string().max(40).optional(),
  subjectName: z.string().max(80).optional(),
  studentId: z.string().max(40).optional(),
  semester: z.string().max(30).optional(),
  sortBy: z.enum(["score", "assessedAt", "studentName"]).default("assessedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

const createRecordSchema = z.object({
  studentId: z.string().trim().min(1, "Siswa wajib dipilih"),
  subjectName: z.string().trim().min(2, "Mata pelajaran wajib diisi").max(80),
  assessmentType: z.enum(["UH1", "UH2", "PTS", "PAS", "TKA"]).default("UH1"),
  score: z.coerce.number().min(0, "Nilai minimal 0").max(100, "Nilai maksimal 100"),
  semester: z.string().trim().default("Sem 5"),
  academicYear: z.string().trim().default("2024/2025"),
});

const updateRecordSchema = z.object({
  id: z.string().trim().min(1, "ID nilai wajib diisi"),
  score: z.coerce.number().min(0).max(100).optional(),
  assessmentType: z.enum(["UH1", "UH2", "PTS", "PAS", "TKA"]).optional(),
  subjectName: z.string().trim().min(2).max(80).optional(),
});

const ACADEMIC_WRITE_ROLES = ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER"];

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    const parsed = querySchema.safeParse(extractQueryParams(req));
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Parameter tidak valid", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { page, perPage, search, assessmentType, className, subjectName, studentId, semester, sortBy, sortOrder } =
      parsed.data;
    let records = [...(await getAcademicRecords())];

    if (user.role === "STUDENT") {
      records = records.filter((r) => r.studentId === user.profileId);
    } else if (user.role === "PARENT") {
      const childIds = user.profileId ? PARENT_CHILD_LINKS[user.profileId] || [] : [];
      records = records.filter((r) => childIds.includes(r.studentId));
    } else if (user.role === "TEACHER") {
      const teacher = INITIAL_TEACHERS.find(
        (t) => t.id === user.profileId || t.email.toLowerCase() === user.email.toLowerCase()
      );
      const assignedClasses = teacher
        ? teacher.assignedClasses
        : ["XI-RPL-1", "X-DKV-1", "XII-RPL-1"];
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
    if (studentId) records = records.filter((r) => r.studentId === studentId);
    if (semester) records = records.filter((r) => r.semester.toLowerCase() === semester.toLowerCase());
    if (className)
      records = records.filter((r) => r.className.toLowerCase().includes(className.toLowerCase()));
    if (subjectName)
      records = records.filter((r) =>
        r.subjectName.toLowerCase().includes(subjectName.toLowerCase())
      );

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
        if (aVal === bVal) return 0;
        return sortOrder === "asc" ? (aVal < bVal ? -1 : 1) : aVal > bVal ? -1 : 1;
      }
      return 0;
    });

    const total = records.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const paginated = records.slice((page - 1) * perPage, page * perPage);

    const scores = records.map((r) => r.score);
    const avg = scores.length
      ? parseFloat((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1))
      : 0;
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
        aggregates: {
          avg,
          highest,
          lowest,
          passingCount,
          passingRate: scores.length
            ? parseFloat(((passingCount / scores.length) * 100).toFixed(1))
            : 0,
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
    if (!ACADEMIC_WRITE_ROLES.includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Hanya Guru, Kepala Sekolah, atau Super Admin yang dapat menginput nilai." },
        { status: 403 }
      );
    }

    const bodyResult = await parseJsonBody(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = createRecordSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Validasi input nilai gagal", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const student = (await getStudents()).find((s) => s.id === d.studentId);
    if (!student) {
      return NextResponse.json({ success: false, error: "Siswa tidak ditemukan." }, { status: 404 });
    }

    const created = await addAcademicRecord({
      id: `ar_${Date.now()}`,
      studentId: student.id,
      studentName: student.fullName,
      className: student.className,
      subjectName: d.subjectName,
      assessmentType: d.assessmentType,
      score: d.score,
      letterGrade: computeLetterGrade(d.score),
      semester: d.semester,
      academicYear: d.academicYear,
      assessedAt: new Date().toISOString().split("T")[0],
    });

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "ACADEMIC_CRUD",
      resource: `academic_record:${created.id}`,
      details: `Input nilai ${created.assessmentType} ${created.subjectName} untuk ${created.studentName}: ${created.score} (${created.letterGrade})`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json(
      { success: true, message: `Nilai ${created.studentName} (${created.score}) berhasil disimpan.`, data: created },
      { status: 201 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan nilai";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }
    if (!ACADEMIC_WRITE_ROLES.includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Peran Anda tidak diizinkan mengubah nilai akademik." },
        { status: 403 }
      );
    }

    const bodyResult = await parseJsonBody(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = updateRecordSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Validasi pembaruan nilai gagal", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { id, ...patch } = parsed.data;
    const updated = await updateAcademicRecord(id, patch);
    if (!updated) {
      return NextResponse.json({ success: false, error: "Data nilai tidak ditemukan." }, { status: 404 });
    }

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "ACADEMIC_CRUD",
      resource: `academic_record:${updated.id}`,
      details: `Mengubah nilai ${updated.subjectName} (${updated.studentName}) menjadi ${updated.score} (${updated.letterGrade})`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json({
      success: true,
      message: `Nilai ${updated.studentName} berhasil diubah menjadi ${updated.score} (${updated.letterGrade}).`,
      data: updated,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui nilai";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }
    if (!["SUPER_ADMIN", "TEACHER"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Hanya Super Admin atau Guru yang dapat menghapus entri nilai." },
        { status: 403 }
      );
    }

    const id = req.nextUrl.searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ success: false, error: "Parameter id wajib disertakan." }, { status: 400 });
    }

    const removed = await deleteAcademicRecord(id);
    if (!removed) {
      return NextResponse.json({ success: false, error: "Data nilai tidak ditemukan." }, { status: 404 });
    }

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "ACADEMIC_CRUD",
      resource: `academic_record:${removed.id}`,
      details: `Menghapus entri nilai ${removed.subjectName} milik ${removed.studentName}`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json({
      success: true,
      message: `Entri nilai "${removed.subjectName}" berhasil dihapus.`,
      data: removed,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menghapus nilai";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
