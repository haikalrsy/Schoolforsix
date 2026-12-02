import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  INITIAL_TEACHERS,
  PARENT_CHILD_LINKS,
} from "@/lib/data/mock-school-data";
import {
  getStudents,
  addStudent,
  updateStudent,
  deleteStudent,
  getAcademicRecords,
  appendAuditLog,
} from "@/lib/data/runtime-store";
import { extractQueryParams, parseJsonBody } from "@/lib/validation/http";
import { z } from "zod";

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(500).default(20),
  search: z.string().max(120).optional(),
  gradeLevel: z.coerce.number().int().min(10).max(12).optional(),
  major: z.enum(["BR", "MP", "AK", "DKV", "RPL"]).optional(),
  status: z.string().max(40).optional(),
  sortBy: z.enum(["fullName", "nisn", "gradeLevel", "gpa"]).default("fullName"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

const createStudentSchema = z.object({
  nisn: z.string().trim().min(5, "NISN minimal 5 digit").max(20),
  nis: z.string().trim().min(4, "NIS minimal 4 digit").max(20),
  fullName: z.string().trim().min(2, "Nama lengkap wajib diisi").max(120),
  gender: z.enum(["M", "F"]).default("M"),
  className: z.string().trim().min(2, "Kelas wajib diisi").max(30),
  gradeLevel: z.coerce.number().int().min(10).max(12).default(10),
  major: z.enum(["BR", "MP", "AK", "DKV", "RPL"]).default("RPL"),
  academicStatus: z.enum(["Aktif", "Cuti", "Lulus"]).default("Aktif"),
  email: z.string().trim().email("Format email tidak valid").optional().or(z.literal("")),
  gpa: z.coerce.number().min(0).max(100).default(80),
  attendancePct: z.coerce.number().min(0).max(100).default(95),
});

const updateStudentSchema = z.object({
  id: z.string().trim().min(1, "ID siswa wajib diisi"),
  fullName: z.string().trim().min(2).max(120).optional(),
  className: z.string().trim().min(2).max(30).optional(),
  gradeLevel: z.coerce.number().int().min(10).max(12).optional(),
  major: z.enum(["BR", "MP", "AK", "DKV", "RPL"]).optional(),
  academicStatus: z.enum(["Aktif", "Cuti", "Lulus"]).optional(),
  gpa: z.coerce.number().min(0).max(100).optional(),
  attendancePct: z.coerce.number().min(0).max(100).optional(),
});

const STUDENT_WRITE_ROLES = ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "ADMIN_STAFF"];

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const parsed = querySchema.safeParse(extractQueryParams(req));
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Parameter permintaan tidak valid", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { page, perPage, search, gradeLevel, major, status, sortBy, sortOrder } = parsed.data;

    let students = [...(await getStudents())];

    // Role-based access scoping
    if (user.role === "STUDENT") {
      students = students.filter((s) => s.id === user.profileId);
    } else if (user.role === "PARENT") {
      const childIds = user.profileId ? PARENT_CHILD_LINKS[user.profileId] || [] : [];
      students = students.filter((s) => childIds.includes(s.id));
    } else if (user.role === "TEACHER") {
      const teacher = INITIAL_TEACHERS.find(
        (t) => t.id === user.profileId || t.email.toLowerCase() === user.email.toLowerCase()
      );
      const teacherClasses = teacher
        ? teacher.assignedClasses
        : ["XI-RPL-1", "X-DKV-1", "XII-RPL-1"];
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
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const paginated = students.slice((page - 1) * perPage, page * perPage);

    const allRecords = await getAcademicRecords();
    const enriched = paginated.map((s) => {
      const records = allRecords.filter((r) => r.studentId === s.id);
      const avgScore =
        records.length > 0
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

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }
    if (!STUDENT_WRITE_ROLES.includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Peran Anda tidak diizinkan menambah data siswa." },
        { status: 403 }
      );
    }

    const bodyResult = await parseJsonBody(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = createStudentSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Validasi data siswa gagal", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const emailFallback = `${d.fullName.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@smkn46.sch.id`;
    const created = await addStudent({
      id: `s_${Date.now()}`,
      nisn: d.nisn,
      nis: d.nis,
      fullName: d.fullName,
      gender: d.gender,
      birthDate: "2008-01-01",
      birthPlace: "Jakarta",
      className: d.className,
      gradeLevel: d.gradeLevel,
      major: d.major,
      academicStatus: d.academicStatus,
      email: d.email || emailFallback,
      gpa: d.gpa,
      attendancePct: d.attendancePct,
    });

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "STUDENT_CRUD",
      resource: `student:${created.id}`,
      details: `Menambahkan siswa baru: ${created.fullName} (${created.className})`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json(
      { success: true, message: `Siswa "${created.fullName}" berhasil ditambahkan.`, data: created },
      { status: 201 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menambah siswa";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }
    if (!STUDENT_WRITE_ROLES.includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Peran Anda tidak diizinkan mengubah data siswa." },
        { status: 403 }
      );
    }

    const bodyResult = await parseJsonBody(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = updateStudentSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Validasi pembaruan siswa gagal", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { id, ...patch } = parsed.data;
    const updated = await updateStudent(id, patch);
    if (!updated) {
      return NextResponse.json({ success: false, error: "Siswa tidak ditemukan." }, { status: 404 });
    }

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "STUDENT_CRUD",
      resource: `student:${updated.id}`,
      details: `Memperbarui profil siswa: ${updated.fullName} (${updated.className} · ${updated.academicStatus})`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json({
      success: true,
      message: `Data siswa "${updated.fullName}" berhasil diperbarui.`,
      data: updated,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui siswa";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }
    if (!["SUPER_ADMIN", "ADMIN_STAFF"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Hanya Super Admin atau Staf TU yang dapat menghapus data siswa." },
        { status: 403 }
      );
    }

    const id = req.nextUrl.searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ success: false, error: "Parameter id wajib disertakan." }, { status: 400 });
    }

    const removed = await deleteStudent(id);
    if (!removed) {
      return NextResponse.json({ success: false, error: "Siswa tidak ditemukan." }, { status: 404 });
    }

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "STUDENT_CRUD",
      resource: `student:${removed.id}`,
      details: `Menghapus data siswa: ${removed.fullName} (${removed.nisn})`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json({
      success: true,
      message: `Data siswa "${removed.fullName}" berhasil dihapus.`,
      data: removed,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menghapus siswa";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
