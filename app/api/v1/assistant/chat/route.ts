import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { callGrokAPI, GrokClientError } from "@/lib/ai/grok-client";
import { buildSystemPrompt } from "@/lib/ai/prompt-templates";
import { executeAnalyticsTool } from "@/lib/ai/tool-registry";
import { ANALYTICS_TOOLS, SchoolMindResponseSchema, SchoolMindResponse, AiMessage, ToolName } from "@/types/ai";
import { z } from "zod";

const chatRequestSchema = z.object({
  message: z.string().min(1, "Pesan tidak boleh kosong").max(2000, "Pesan terlalu panjang (maks 2000 karakter)"),
  conversationId: z.string().uuid().optional(),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() })).max(10).optional(),
});

// Build tool definitions for Grok's function-calling format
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

function buildFallbackResponse(userMessage: string): SchoolMindResponse {
  return {
    answer: `Maaf, saya tidak dapat memproses pertanyaan Anda saat ini karena koneksi ke xAI Grok API belum dikonfigurasi atau sedang tidak tersedia.\n\nUntuk mengaktifkan fitur AI, tambahkan **XAI_API_KEY** yang valid pada environment variables Anda.\n\nSebagai alternatif, Anda dapat melihat data secara langsung melalui menu **School Data Center** di sidebar.\n\nPertanyaan Anda: *"${userMessage}"*`,
    intent: "fallback_no_api_key",
    insights: [
      "AI Assistant memerlukan XAI_API_KEY yang valid untuk beroperasi.",
      "Semua fitur manajemen data tersedia melalui menu navigasi.",
    ],
    sources: [],
    limitations: ["Koneksi ke xAI Grok API tidak tersedia. Konfigurasikan XAI_API_KEY di file .env."],
    generated_at: new Date().toISOString(),
  };
}

export async function POST(req: NextRequest) {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

  try {
    // 1. Authenticate
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    // 2. Validate request body
    const body = await req.json();
    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Validasi input gagal.", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { message, history = [] } = parsed.data;

    // 3. Build conversation context (max 10 history turns)
    const systemPrompt = buildSystemPrompt(user);
    const allowedTools = buildGrokTools(user.role);

    const conversationMessages: AiMessage[] = [
      { role: "system", content: systemPrompt },
      ...history.slice(-10),
      { role: "user", content: message },
    ];

    let finalResponse: SchoolMindResponse;

    try {
      // 4. First call: Let Grok decide which tools to use
      const firstGrokResponse = await callGrokAPI({
        messages: conversationMessages,
        tools: allowedTools,
        toolChoice: "auto",
        temperature: 0.2,
        maxTokens: 1200,
      });

      const firstChoice = firstGrokResponse.choices[0];

      // 5. If Grok wants to call tools, execute them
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

        // Execute each tool call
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
              content: JSON.stringify({ tool: toolName, result: result.data, success: result.success, error: result.error }),
              tool_call_id: tc.id,
            };
          })
        );

        // Add tool results to conversation and get final response
        const secondGrokResponse = await callGrokAPI({
          messages: [
            ...toolResultMessages,
            ...toolResults,
          ],
          responseFormat: { type: "json_object" },
          temperature: 0.2,
          maxTokens: 1500,
        });

        const rawContent = secondGrokResponse.choices[0]?.message?.content || "{}";
        const parsed2 = SchoolMindResponseSchema.safeParse(JSON.parse(rawContent));
        if (parsed2.success) {
          finalResponse = parsed2.data as SchoolMindResponse;
        } else {
          // Grok responded but not in schema — wrap the raw text
          finalResponse = {
            answer: rawContent.includes("{") ? JSON.parse(rawContent).answer || rawContent : rawContent,
            intent: "general",
            insights: [],
            sources: [{ type: "calculated", name: "xAI Grok Analysis" }],
            limitations: [],
            generated_at: new Date().toISOString(),
          };
        }
      } else {
        // No tool calls — Grok answered directly (should be JSON)
        const rawContent = firstChoice.message.content || "{}";
        let parsedDirectly: Partial<SchoolMindResponse> = {};
        try {
          parsedDirectly = JSON.parse(rawContent);
        } catch {
          parsedDirectly = { answer: rawContent };
        }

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

      // 6. Log token usage
      const totalTokens = firstGrokResponse.usage?.total_tokens || 0;
      console.info(`[SchoolMind AI] user=${user.uuid} role=${user.role} tokens=${totalTokens} req=${requestId}`);

    } catch (aiError: unknown) {
      if (aiError instanceof GrokClientError && aiError.statusCode === 401) {
        // API key not configured — return friendly fallback
        finalResponse = buildFallbackResponse(message);
      } else {
        const errMsg = aiError instanceof Error ? aiError.message : "AI processing failed";
        return NextResponse.json(
          { success: false, error: errMsg, requestId },
          { status: 503 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      data: finalResponse,
      meta: { requestId, timestamp: new Date().toISOString() },
    });

  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json(
      { success: false, error: msg, requestId },
      { status: 500 }
    );
  }
}
