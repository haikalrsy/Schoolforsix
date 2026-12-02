import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { detectFacilityAnomalies } from "@/lib/ml/facility-anomaly";
import { getFacilities, getFacilityReports, appendAuditLog } from "@/lib/data/runtime-store";

export async function GET(req: NextRequest) {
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

    const [facilities, liveReports] = await Promise.all([getFacilities(), getFacilityReports()]);
    const result = detectFacilityAnomalies(facilities, liveReports);

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "ML_RUN",
      resource: "model:facility_anomaly_zscore",
      details: `Deteksi anomali sarpras: ${result.anomalies.length} anomali terdeteksi dari data sarpras`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menjalankan deteksi anomali";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
