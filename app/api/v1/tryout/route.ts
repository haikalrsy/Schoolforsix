import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { INITIAL_TEACHERS, PARENT_CHILD_LINKS } from "@/lib/data/mock-school-data";
import {
  getStudents,
  getTryoutAttempts,
  addTryoutAttempt,
  appendAuditLog,
} from "@/lib/data/runtime-store";
import { parseJsonBody } from "@/lib/validation/http";
import { z } from "zod";

const submitTryoutSchema = z.object({
  mode: z.enum(["TKA", "SNBT"]),
  subtestId: z.string().trim().min(2),
  subtestName: z.string().trim().min(2),
  score: z.coerce.number().min(0).max(1000),
  correctCount: z.coerce.number().int().min(0),
  totalQuestions: z.coerce.number().int().min(1),
  categoryLabel: z.string().trim().min(2),
  targetPtn: z.string().trim().optional(),
  targetProdi: z.string().trim().optional(),
  targetPassingScore: z.coerce.number().optional(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    let attempts = [...(await getTryoutAttempts())];

    if (user.role === "STUDENT") {
      attempts = attempts.filter((a) => a.studentId === user.profileId);
    } else if (user.role === "PARENT") {
      const childIds = user.profileId ? PARENT_CHILD_LINKS[user.profileId] || [] : [];
      attempts = attempts.filter((a) => childIds.includes(a.studentId));
    } else if (user.role === "TEACHER") {
      const teacher = INITIAL_TEACHERS.find(
        (t) => t.id === user.profileId || t.email.toLowerCase() === user.email.toLowerCase()
      );
      const classes = teacher ? teacher.assignedClasses : ["XI-RPL-1", "XII-RPL-1"];
      attempts = attempts.filter((a) => classes.includes(a.className));
    } else if (!["SUPER_ADMIN", "SCHOOL_PRINCIPAL"].includes(user.role)) {
      attempts = [];
    }

    return NextResponse.json({
      success: true,
      data: attempts,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memuat data tryout";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    // Hanya MURID yang boleh mengerjakan dan mengirim tryout
    if (user.role !== "STUDENT") {
      return NextResponse.json(
        { success: false, error: "Hanya akun Siswa yang dapat mengerjakan soal tryout." },
        { status: 403 }
      );
    }

    const bodyResult = await parseJsonBody(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = submitTryoutSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Data hasil tryout tidak valid", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const student = (await getStudents()).find((s) => s.id === user.profileId);
    const d = parsed.data;

    const created = await addTryoutAttempt({
      id: `to_${Date.now()}`,
      studentId: student?.id || user.profileId || user.id,
      studentName: student?.fullName || user.fullName,
      className: student?.className || "XII-RPL-1",
      major: student?.major || "RPL",
      mode: d.mode,
      subtestId: d.subtestId,
      subtestName: d.subtestName,
      score: d.score,
      correctCount: d.correctCount,
      totalQuestions: d.totalQuestions,
      categoryLabel: d.categoryLabel,
      targetPtn: d.targetPtn,
      targetProdi: d.targetProdi,
      targetPassingScore: d.targetPassingScore,
      attemptedAt: new Date().toISOString(),
    });

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "TRYOUT_SUBMIT",
      resource: `tryout:${created.subtestId}`,
      details: `Menyelesaikan ${created.mode} ${created.subtestName} — Skor: ${created.score} (${created.categoryLabel})`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json(
      { success: true, message: "Hasil tryout berhasil disimpan.", data: created },
      { status: 201 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan hasil tryout";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
