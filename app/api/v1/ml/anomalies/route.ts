import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { detectFacilityAnomalies } from "@/lib/ml/facility-anomaly";
import { INITIAL_FACILITIES, INITIAL_FACILITY_REPORTS } from "@/lib/data/mock-school-data";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    if (!["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "ADMIN_STAFF"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Akses ditolak. Deteksi anomali fasilitas hanya untuk Pimpinan & Staf Sarpras." },
        { status: 403 }
      );
    }

    const result = detectFacilityAnomalies(INITIAL_FACILITIES, INITIAL_FACILITY_REPORTS);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menjalankan deteksi anomali";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
