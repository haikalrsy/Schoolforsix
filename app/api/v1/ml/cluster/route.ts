import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { runStudentSegmentation } from "@/lib/ml/student-clustering";
import { INITIAL_STUDENTS } from "@/lib/data/mock-school-data";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    if (!["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Akses ditolak. Segmentasi akademik hanya untuk Pimpinan & Guru." },
        { status: 403 }
      );
    }

    const result = runStudentSegmentation(INITIAL_STUDENTS, 3);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menjalankan segmentasi siswa";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
