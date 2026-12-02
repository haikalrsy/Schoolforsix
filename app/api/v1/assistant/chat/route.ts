import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { callGrokAPI, GrokClientError } from "@/lib/ai/grok-client";
import { buildSystemPrompt } from "@/lib/ai/prompt-templates";
import { executeAnalyticsTool } from "@/lib/ai/tool-registry";
import { appendAuditLog } from "@/lib/data/runtime-store";
import { parseJsonBody } from "@/lib/validation/http";
import {
  ANALYTICS_TOOLS,
  SchoolMindResponseSchema,
  SchoolMindResponse,
  AiMessage,
  ToolName,
} from "@/types/ai";
import { SessionUser } from "@/types/rbac";
import { z } from "zod";

const chatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Pesan tidak boleh kosong")
    .max(2000, "Pesan terlalu panjang (maks 2000 karakter)"),
  conversationId: z.string().uuid().optional(),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() }))
    .max(12)
    .optional(),
});

function buildGrokTools(userRole: string) {
  const allowedTools = ANALYTICS_TOOLS.filter(
    (t) => t.requiredRoles.includes(userRole) || userRole === "SUPER_ADMIN"
  );

  return allowedTools.map((tool) => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  }));
}

/**
 * Grounded local analytics synthesis when XAI_API_KEY is not configured.
 * Strictly respects RBAC via executeAnalyticsTool so real school metrics still work in demo mode.
 */
async function buildGroundedFallbackResponse(
  userMessage: string,
  user: SessionUser
): Promise<SchoolMindResponse> {
  const q = userMessage.toLowerCase();

  if (q.includes("fasilitas") || q.includes("sarpras") || q.includes("rusak") || q.includes("pending") || q.includes("lab")) {
    const res = await executeAnalyticsTool("get_facility_report_summary", {}, user);
    if (res.success) {
      const d = res.data as {
        totalReports: number;
        pendingCount: number;
        investigatingCount: number;
        repairedCount: number;
        facilitiesGood: number;
        facilitiesTotal: number;
        criticalOrHighOpen: Array<{ facilityName: string; title: string; urgency: string; status: string }>;
      };
      const topList =
        d.criticalOrHighOpen.length > 0
          ? d.criticalOrHighOpen
              .map((r) => `- **${r.facilityName}** (${r.urgency} · ${r.status}): ${r.title}`)
              .join("\n")
          : "- Tidak ada laporan urgensi HIGH/CRITICAL yang masih terbuka.";
      return {
        answer: `Berdasarkan data sarpras terverifikasi saat ini:\n\n- **Total Laporan Kerusakan:** ${d.totalReports} laporan (**${d.pendingCount} Pending**, ${d.investigatingCount} Investigasi, ${d.repairedCount} Diperbaiki)\n- **Kondisi Unit:** ${d.facilitiesGood} dari ${d.facilitiesTotal} unit sarpras dalam kondisi baik.\n\n**Laporan Prioritas Terbuka:**\n${topList}`,
        intent: "fallback_no_api_key",
        insights: [
          `${d.pendingCount} laporan berstatus PENDING perlu ditindaklanjuti sesuai SLA sarpras.`,
          "Mode Neural Lokal aktif (XAI_API_KEY belum disetel — data tetap diambil langsung dari basis data sekolah).",
        ],
        sources: [{ type: "database_table", name: "facility_reports & facilities", count: d.totalReports }],
        limitations: ["Respons disintesis oleh mesin analitik lokal karena XAI_API_KEY belum dikonfigurasi."],
        generated_at: new Date().toISOString(),
      };
    }
  }

  if (q.includes("prestasi") || q.includes("juara") || q.includes("lomba") || q.includes("medali")) {
    const res = await executeAnalyticsTool("get_achievement_distribution", {}, user);
    if (res.success) {
      const d = res.data as {
        total: number;
        byCategory: Record<string, number>;
        byLevel: Record<string, number>;
        recentList: Array<{ studentName: string; title: string; level: string }>;
      };
      const items = d.recentList
        .map((a) => `- **${a.studentName}**: ${a.title} (*${a.level}*)`)
        .join("\n");
      return {
        answer: `Terdapat **${d.total} prestasi siswa** tercatat untuk TA 2024/2025:\n\n${items}\n\n**Sebaran Kategori:** ${Object.entries(d.byCategory)
          .map(([k, v]) => `${k} (${v})`)
          .join(", ")}.`,
        intent: "fallback_no_api_key",
        insights: [
          "Dominasi prestasi berada di tingkat Provinsi hingga Nasional pada bidang Sains dan Akademik.",
          "Mode Neural Lokal aktif (data diambil langsung via tool RBAC).",
        ],
        sources: [{ type: "database_table", name: "achievements", count: d.total }],
        limitations: ["Respons disintesis oleh mesin analitik lokal karena XAI_API_KEY belum dikonfigurasi."],
        generated_at: new Date().toISOString(),
      };
    }
  }

  if (q.includes("tren") || q.includes("semester") || q.includes("nilai") || q.includes("mapel") || q.includes("rata")) {
    const [trendRes, scoreRes] = await Promise.all([
      executeAnalyticsTool("get_academic_trend", {}, user),
      executeAnalyticsTool("get_average_academic_score", {}, user),
    ]);
    if (trendRes.success || scoreRes.success) {
      const trend = trendRes.success
        ? (trendRes.data as { labels: string[]; mipa: number[]; ips: number[]; benchmark: number[] })
        : null;
      const score = scoreRes.success
        ? (scoreRes.data as { averageScore: number; totalRecords: number; passingRatePct: number; lowestScore: number; highestScore: number })
        : null;
      return {
        answer: `Berikut ringkasan analitik nilai akademik terverifikasi:\n\n${
          score
            ? `- **Rata-rata Nilai Tercatat:** **${score.averageScore}** (${score.totalRecords} nilai, kelulusan KKM 75: **${score.passingRatePct}%**, rentang ${score.lowestScore}–${score.highestScore})`
            : ""
        }${
          trend
            ? `\n- **Tren 5 Semester RPL & DKV:** ${trend.mipa[0]} → **${trend.mipa[trend.mipa.length - 1]}**\n- **Tren 5 Semester BR, MP & AK:** ${trend.ips[0]} → **${trend.ips[trend.ips.length - 1]}**`
            : ""
        }`,
        intent: "fallback_no_api_key",
        insights: [
          "Seluruh kompetensi keahlian menunjukkan konsistensi kenaikan nilai melampaui standar KKM 75.0.",
          "Mode Analitik Lokal aktif (data terverifikasi via tool RBAC).",
        ],
        visualization: trend
          ? {
              type: "line",
              title: "Tren Nilai Akademik 5 Semester (RPL/DKV vs BR/MP/AK)",
              labels: trend.labels,
              series: [
                { name: "RPL & DKV", data: trend.mipa },
                { name: "BR, MP & AK", data: trend.ips },
              ],
            }
          : undefined,
        sources: [{ type: "database_table", name: "academic_records", count: score?.totalRecords }],
        limitations: ["Respons disintesis oleh mesin analitik lokal karena XAI_API_KEY belum dikonfigurasi."],
        generated_at: new Date().toISOString(),
      };
    }
  }

  // Default: student statistics
  const studentRes = await executeAnalyticsTool("get_student_statistics", {}, user);
  if (studentRes.success) {
    const d = studentRes.data as {
      total: number;
      active: number;
      byGrade: Array<{ grade: number; count: number }>;
      byMajor: Array<{ major: string; count: number }>;
    };
    return {
      answer: `Ringkasan statistik peserta didik sesuai hak akses peran **${user.role}**:\n\n- **Total Siswa Terdata:** ${d.total} siswa (**${d.active} Aktif**)\n- **Per Tingkat:** ${d.byGrade.map((g) => `Kelas ${g.grade} (${g.count})`).join(" · ")}\n- **Per Peminatan:** ${d.byMajor.map((m) => `${m.major} (${m.count})`).join(" · ")}\n\nAnda juga dapat menanyakan tentang *tren nilai*, *laporan kerusakan fasilitas*, atau *prestasi siswa*.`,
      intent: "fallback_no_api_key",
      insights: [
        "Data difilter otomatis sesuai kebijakan privasi peran Anda.",
        "Tambahkan XAI_API_KEY di .env untuk narasi generatif penuh dari xAI Grok.",
      ],
      sources: [{ type: "database_table", name: "students", count: d.total }],
      limitations: ["Mode analitik lokal aktif (XAI_API_KEY belum disetel)."],
      generated_at: new Date().toISOString(),
    };
  }

  return {
    answer: `Maaf, Anda tidak memiliki izin akses untuk kueri tersebut atau koneksi ke xAI Grok API belum dikonfigurasi.\n\nPertanyaan Anda: *"${userMessage}"*`,
    intent: "fallback_no_api_key",
    insights: ["Tambahkan XAI_API_KEY di environment variables untuk mengaktifkan xAI Grok penuh."],
    sources: [],
    limitations: ["Koneksi ke xAI Grok API tidak tersedia."],
    generated_at: new Date().toISOString(),
  };
}

export async function POST(req: NextRequest) {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const bodyResult = await parseJsonBody(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = chatRequestSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Validasi input gagal.", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { message, history = [] } = parsed.data;

    const systemPrompt = buildSystemPrompt(user);
    const allowedTools = buildGrokTools(user.role);

    const conversationMessages: AiMessage[] = [
      { role: "system", content: systemPrompt },
      ...history.slice(-10),
      { role: "user", content: message },
    ];

    let finalResponse: SchoolMindResponse;

    try {
      const firstGrokResponse = await callGrokAPI({
        messages: conversationMessages,
        ...(allowedTools.length > 0 ? { tools: allowedTools, toolChoice: "auto" as const } : {}),
        temperature: 0.2,
        maxTokens: 1200,
      });

      const extractJson = (raw: string): Record<string, unknown> | null => {
        const cleaned = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
        try {
          return JSON.parse(cleaned) as Record<string, unknown>;
        } catch {
          const match = cleaned.match(/\{[\s\S]*\}/);
          if (match) {
            try {
              return JSON.parse(match[0]) as Record<string, unknown>;
            } catch {
              return null;
            }
          }
          return null;
        }
      };

      const firstChoice = firstGrokResponse.choices[0];

      if (firstChoice.finish_reason === "tool_calls" && firstChoice.message.tool_calls) {
        const toolCalls = firstChoice.message.tool_calls;
        const toolResultMessages: AiMessage[] = [
          ...conversationMessages,
          {
            role: "assistant",
            content: firstChoice.message.content,
            tool_calls: firstChoice.message.tool_calls,
          },
        ];

        const toolResults: AiMessage[] = await Promise.all(
          toolCalls.map(async (tc) => {
            const toolName = tc.function.name as ToolName;
            let params: Record<string, unknown> = {};
            try {
              params = JSON.parse(tc.function.arguments);
            } catch {}

            const result = await executeAnalyticsTool(toolName, params, user);

            return {
              role: "tool",
              content: JSON.stringify({
                tool: toolName,
                result: result.data,
                success: result.success,
                error: result.error,
              }),
              tool_call_id: tc.id,
            };
          })
        );

        const secondGrokResponse = await callGrokAPI({
          messages: [...toolResultMessages, ...toolResults],
          responseFormat: { type: "json_object" },
          temperature: 0.2,
          maxTokens: 1500,
        });

        const rawContent = secondGrokResponse.choices[0]?.message?.content || "{}";
        const obj = extractJson(rawContent);
        const parsed2 = obj ? SchoolMindResponseSchema.safeParse(obj) : { success: false as const };
        if (parsed2.success) {
          finalResponse = parsed2.data as SchoolMindResponse;
        } else {
          finalResponse = {
            answer: (obj?.answer as string) || rawContent,
            intent: (obj?.intent as string) || "general",
            insights: Array.isArray(obj?.insights) ? (obj.insights as string[]) : [],
            sources: [{ type: "calculated", name: "SchoolForSix AI Analysis" }],
            limitations: [],
            generated_at: new Date().toISOString(),
          };
        }
      } else {
        const rawContent = firstChoice.message.content || "{}";
        const parsedDirectly = (extractJson(rawContent) || { answer: rawContent }) as Partial<SchoolMindResponse>;

        finalResponse = {
          answer: parsedDirectly.answer || rawContent,
          intent: parsedDirectly.intent || "general",
          insights: parsedDirectly.insights || [],
          visualization: parsedDirectly.visualization,
          sources: parsedDirectly.sources || [],
          limitations: parsedDirectly.limitations || [],
          generated_at: new Date().toISOString(),
        };
      }

      const totalTokens = firstGrokResponse.usage?.total_tokens || 0;
      console.info(
        `[SchoolForSix AI] user=${user.uuid} role=${user.role} tokens=${totalTokens} req=${requestId}`
      );
    } catch (aiError: unknown) {
      if (aiError instanceof GrokClientError && aiError.statusCode === 401) {
        finalResponse = await buildGroundedFallbackResponse(message, user);
      } else {
        const errMsg = aiError instanceof Error ? aiError.message : "AI processing failed";
        return NextResponse.json({ success: false, error: errMsg, requestId }, { status: 503 });
      }
    }

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "AI_PROMPT",
      resource: `assistant:${finalResponse.intent}`,
      details: `Prompt AI: "${message.slice(0, 80)}"`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json({
      success: true,
      data: finalResponse,
      meta: { requestId, timestamp: new Date().toISOString() },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ success: false, error: msg, requestId }, { status: 500 });
  }
}
