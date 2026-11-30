import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { forecastAcademicTrend } from "@/lib/ml/academic-forecasting";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    if (!["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Akses ditolak. Fitur analitik prediktif hanya untuk Pimpinan & Guru." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const major = searchParams.get("major") || "ALL";

    const mipaHistory = [
      { termLabel: "Sem 1 22/23", termIndex: 0, averageScore: 76.4 },
      { termLabel: "Sem 2 22/23", termIndex: 1, averageScore: 77.8 },
      { termLabel: "Sem 1 23/24", termIndex: 2, averageScore: 79.1 },
      { termLabel: "Sem 2 23/24", termIndex: 3, averageScore: 81.3 },
      { termLabel: "Sem 1 24/25", termIndex: 4, averageScore: 83.2 },
    ];

    const ipsHistory = [
      { termLabel: "Sem 1 22/23", termIndex: 0, averageScore: 74.2 },
      { termLabel: "Sem 2 22/23", termIndex: 1, averageScore: 75.1 },
      { termLabel: "Sem 1 23/24", termIndex: 2, averageScore: 76.5 },
      { termLabel: "Sem 2 23/24", termIndex: 3, averageScore: 78.0 },
      { termLabel: "Sem 1 24/25", termIndex: 4, averageScore: 79.8 },
    ];

    const overallHistory = mipaHistory.map((m, i) => ({
      termLabel: m.termLabel,
      termIndex: m.termIndex,
      averageScore: parseFloat(((m.averageScore + ipsHistory[i].averageScore) / 2).toFixed(2)),
    }));

    const selected =
      major === "MIPA" ? mipaHistory : major === "IPS" ? ipsHistory : overallHistory;

    const result = forecastAcademicTrend(selected, 2);

    return NextResponse.json({
      success: true,
      data: {
        major,
        forecast: result,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menjalankan model peramalan";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
