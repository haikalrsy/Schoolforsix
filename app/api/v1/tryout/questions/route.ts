import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import prisma from "@/lib/db/prisma";
import { TRYOUT_QUESTIONS, TryoutQuestion } from "@/lib/data/tryout-data";
import { extractQueryParams } from "@/lib/validation/http";
import { z } from "zod";

const querySchema = z.object({
  mode: z.enum(["TKA", "SNBT"]),
  subtestId: z.string().min(2).max(64),
  limit: z.coerce.number().int().min(1).max(30).default(10),
});

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    const parsed = querySchema.safeParse(extractQueryParams(req));
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Parameter soal tidak valid", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { mode, subtestId, limit } = parsed.data;

    const dbRows = await prisma.questionBank.findMany({
      where: { mode, subtestId },
      select: {
        id: true,
        sourceId: true,
        mode: true,
        subtestId: true,
        subject: true,
        level: true,
        prompt: true,
        options: true,
        correctIndex: true,
      },
    });

    if (dbRows.length > 0) {
      const picked = shuffleArray(dbRows).slice(0, limit);
      const questions: TryoutQuestion[] = picked.map((row) => ({
        id: row.sourceId || row.id.toString(),
        mode: row.mode === "TKA" ? "TKA" : "SNBT",
        subtestId: row.subtestId,
        topic: `${row.subject} · ${row.level}`,
        question: row.prompt,
        options: Array.isArray(row.options) ? (row.options as string[]) : [],
        correctIndex: row.correctIndex,
        explanation: `Sumber: Dataset IndoMMLU (${row.subject} - ${row.level}).`,
      }));

      return NextResponse.json({
        success: true,
        data: questions,
        meta: {
          totalAvailable: dbRows.length,
          source: "indommlu_neon",
        },
      });
    }

    const fallback = TRYOUT_QUESTIONS.filter(
      (q) => q.mode === mode && q.subtestId === subtestId
    ).slice(0, limit);

    return NextResponse.json({
      success: true,
      data: fallback,
      meta: {
        totalAvailable: fallback.length,
        source: "builtin_fallback",
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memuat bank soal";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
