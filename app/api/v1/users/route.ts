import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { appendAuditLog } from "@/lib/data/runtime-store";
import { parseJsonBody } from "@/lib/validation/http";

const createUserSchema = z.object({
  fullName: z.string().trim().min(3, "Nama lengkap minimal 3 karakter").max(200),
  email: z.string().trim().email("Format email tidak valid").max(200),
  password: z.string().min(6, "Kata sandi minimal 6 karakter").max(100),
  role: z.enum(["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER", "ADMIN_STAFF", "STUDENT", "PARENT"]),
  classId: z.string().optional(),
  gender: z.enum(["L", "P"]).optional().default("L"),
});

const ROLE_DISPLAY: Record<string, string> = {
  SUPER_ADMIN: "Admin Utama",
  SCHOOL_PRINCIPAL: "Kepala Sekolah",
  TEACHER: "Guru",
  ADMIN_STAFF: "Staf Tata Usaha",
  STUDENT: "Siswa",
  PARENT: "Orang Tua / Wali",
};

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    if (!["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "ADMIN_STAFF"].includes(user.role)) {
      return NextResponse.json({ success: false, error: "Akses ditolak." }, { status: 403 });
    }

    const [users, classes] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 350,
        select: {
          id: true,
          fullName: true,
          email: true,
          isActive: true,
          createdAt: true,
          userRoles: { select: { role: { select: { name: true } } }, take: 1 },
          studentProfile: {
            select: {
              classStudents: { select: { class: { select: { name: true } } }, take: 1 },
            },
          },
        },
      }),
      prisma.class.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: users.map((u) => ({
        id: u.id.toString(),
        fullName: u.fullName,
        email: u.email,
        role: u.userRoles[0]?.role?.name || "STUDENT",
        className: u.studentProfile?.classStudents[0]?.class?.name || null,
        isActive: u.isActive,
        createdAt: u.createdAt.toISOString(),
      })),
      classes: classes.map((c) => ({ id: c.id.toString(), name: c.name })),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memuat daftar pengguna";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    if (!["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "ADMIN_STAFF"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Hanya Admin atau Kepala Sekolah yang dapat menambahkan akun." },
        { status: 403 }
      );
    }

    const bodyResult = await parseJsonBody(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = createUserSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Data akun tidak valid", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const normalizedEmail = d.email.toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json(
        { success: false, error: "Email tersebut sudah terdaftar." },
        { status: 409 }
      );
    }

    const school = await prisma.school.findFirst({ select: { id: true } });
    const schoolId = school?.id ?? BigInt(1);

    let roleRecord = await prisma.role.findUnique({ where: { name: d.role } });
    if (!roleRecord) {
      roleRecord = await prisma.role.create({
        data: {
          name: d.role,
          displayName: ROLE_DISPLAY[d.role] || d.role,
        },
      });
    }

    const passwordHash = await hashPassword(d.password);
    const createdUser = await prisma.user.create({
      data: {
        schoolId,
        email: normalizedEmail,
        passwordHash,
        fullName: d.fullName,
        isActive: true,
        userRoles: {
          create: { roleId: roleRecord.id },
        },
      },
    });

    let assignedClassName: string | null = null;
    if (d.role === "STUDENT") {
      const uniqueSuffix = `${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 90 + 10)}`;
      const studentProfile = await prisma.studentProfile.create({
        data: {
          userId: createdUser.id,
          nisn: `00${uniqueSuffix}`,
          nis: `24${uniqueSuffix.slice(-4)}`,
          gender: d.gender,
          birthDate: new Date("2008-01-01"),
          enrollmentYear: new Date().getFullYear(),
          academicStatus: "active",
        },
      });

      if (d.classId && /^\d+$/.test(d.classId)) {
        const cls = await prisma.class.findUnique({ where: { id: BigInt(d.classId) } });
        if (cls) {
          await prisma.classStudent.create({
            data: {
              classId: cls.id,
              studentId: studentProfile.id,
            },
          });
          assignedClassName = cls.name;
        }
      }
    } else if (d.role === "TEACHER") {
      await prisma.teacherProfile.create({
        data: {
          userId: createdUser.id,
          gender: d.gender,
          employmentStatus: "permanent",
        },
      });
    }

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "USER_CRUD",
      resource: `user:${createdUser.id.toString()}`,
      details: `Membuat akun ${ROLE_DISPLAY[d.role] || d.role} baru: ${d.fullName} (${normalizedEmail})`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json(
      {
        success: true,
        message: `Akun ${d.fullName} berhasil dibuat dan siap digunakan untuk login.`,
        data: {
          id: createdUser.id.toString(),
          fullName: createdUser.fullName,
          email: createdUser.email,
          role: d.role,
          className: assignedClassName,
          isActive: createdUser.isActive,
          createdAt: createdUser.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal membuat akun baru";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
