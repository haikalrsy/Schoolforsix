import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth/session";
import { appendAuditLog } from "@/lib/data/runtime-store";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (user) {
      await appendAuditLog({
        actor: user.fullName,
        role: user.role,
        action: "LOGOUT",
        resource: "auth_session",
        details: "Pengguna keluar dari sesi sistem",
        ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
      });
    }

    await clearSessionCookie();
    return NextResponse.json({
      success: true,
      message: "Berhasil keluar dari sistem",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gagal memproses logout";
    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 500 }
    );
  }
}
