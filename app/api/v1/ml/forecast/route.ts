import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { forecastAcademicTrend } from "@/lib/ml/academic-forecasting";
import { appendAuditLog } from "@/lib/data/runtime-store";
import { extractQueryParams } from "@/lib/validation/http";
import { z } from "zod";

const forecastQuerySchema = z.object({
  major: z.enum(["ALL", "BR", "MP", "AK", "DKV", "RPL"]).default("ALL"),
  horizon: z.coerce.number().int().min(1).max(4).default(2),
});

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

    const parsed = forecastQuerySchema.safeParse(extractQueryParams(req));
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Parameter peramalan tidak valid", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { major, horizon } = parsed.data;

    const histories: Record<string, Array<{ termLabel: string; termIndex: number; averageScore: number }>> = {
      RPL: [
        { termLabel: "Sem 1 22/23", termIndex: 0, averageScore: 77.2 },
        { termLabel: "Sem 2 22/23", termIndex: 1, averageScore: 78.6 },
        { termLabel: "Sem 1 23/24", termIndex: 2, averageScore: 80.1 },
        { termLabel: "Sem 2 23/24", termIndex: 3, averageScore: 82.0 },
        { termLabel: "Sem 1 24/25", termIndex: 4, averageScore: 84.1 },
      ],
      DKV: [
        { termLabel: "Sem 1 22/23", termIndex: 0, averageScore: 76.5 },
        { termLabel: "Sem 2 22/23", termIndex: 1, averageScore: 77.9 },
        { termLabel: "Sem 1 23/24", termIndex: 2, averageScore: 79.4 },
        { termLabel: "Sem 2 23/24", termIndex: 3, averageScore: 81.2 },
        { termLabel: "Sem 1 24/25", termIndex: 4, averageScore: 83.4 },
      ],
      AK: [
        { termLabel: "Sem 1 22/23", termIndex: 0, averageScore: 76.8 },
        { termLabel: "Sem 2 22/23", termIndex: 1, averageScore: 78.0 },
        { termLabel: "Sem 1 23/24", termIndex: 2, averageScore: 79.5 },
        { termLabel: "Sem 2 23/24", termIndex: 3, averageScore: 81.8 },
        { termLabel: "Sem 1 24/25", termIndex: 4, averageScore: 83.9 },
      ],
      MP: [
        { termLabel: "Sem 1 22/23", termIndex: 0, averageScore: 74.8 },
        { termLabel: "Sem 2 22/23", termIndex: 1, averageScore: 76.0 },
        { termLabel: "Sem 1 23/24", termIndex: 2, averageScore: 77.4 },
        { termLabel: "Sem 2 23/24", termIndex: 3, averageScore: 79.1 },
        { termLabel: "Sem 1 24/25", termIndex: 4, averageScore: 80.9 },
      ],
      BR: [
        { termLabel: "Sem 1 22/23", termIndex: 0, averageScore: 74.0 },
        { termLabel: "Sem 2 22/23", termIndex: 1, averageScore: 75.2 },
        { termLabel: "Sem 1 23/24", termIndex: 2, averageScore: 76.6 },
        { termLabel: "Sem 2 23/24", termIndex: 3, averageScore: 78.2 },
        { termLabel: "Sem 1 24/25", termIndex: 4, averageScore: 79.8 },
      ],
    };

    const overallHistory = histories.RPL.map((m, i) => {
      const avg =
        (histories.RPL[i].averageScore +
          histories.DKV[i].averageScore +
          histories.AK[i].averageScore +
          histories.MP[i].averageScore +
          histories.BR[i].averageScore) /
        5;
      return {
        termLabel: m.termLabel,
        termIndex: m.termIndex,
        averageScore: parseFloat(avg.toFixed(2)),
      };
    });

    const selected = major === "ALL" ? overallHistory : histories[major] || overallHistory;

    const result = forecastAcademicTrend(selected, horizon);

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "ML_RUN",
      resource: `model:academic_ols_${major}`,
      details: `Peramalan OLS jurusan ${major} (MAE: ${result.evaluation.mae.toFixed(2)}, MAPE: ${result.evaluation.mape.toFixed(1)}%)`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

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
