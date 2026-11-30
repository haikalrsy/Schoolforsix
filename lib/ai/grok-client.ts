import { AiMessage } from "@/types/ai";

const XAI_BASE_URL = process.env.XAI_BASE_URL || "https://api.x.ai/v1";
const XAI_MODEL = process.env.XAI_MODEL || "grok-2-1212";
const XAI_API_KEY = process.env.XAI_API_KEY || "";

export interface GrokRequestOptions {
  messages: AiMessage[];
  tools?: Record<string, unknown>[];
  toolChoice?: "auto" | "none" | { type: string; function: { name: string } };
  temperature?: number;
  maxTokens?: number;
  responseFormat?: { type: "json_object" | "text" };
  stream?: boolean;
}

export interface GrokUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface GrokToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}

export interface GrokMessage {
  role: string;
  content: string | null;
  tool_calls?: GrokToolCall[];
}

export interface GrokResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: GrokMessage;
    finish_reason: string;
  }>;
  usage: GrokUsage;
}

export class GrokClientError extends Error {
  constructor(
    public statusCode: number,
    public errorBody: unknown,
    message: string
  ) {
    super(message);
    this.name = "GrokClientError";
  }
}

/**
 * Core xAI Grok API client — strictly server-side only.
 * Never call this from client components.
 * API key is loaded exclusively from server environment variables.
 */
export async function callGrokAPI(options: GrokRequestOptions): Promise<GrokResponse> {
  if (!XAI_API_KEY || XAI_API_KEY === "xai-demo-key-replace-with-real-key") {
    throw new GrokClientError(
      401,
      { message: "XAI_API_KEY not configured" },
      "xAI Grok API key belum dikonfigurasi. Tambahkan XAI_API_KEY ke environment variables."
    );
  }

  const payload: Record<string, unknown> = {
    model: XAI_MODEL,
    messages: options.messages,
    temperature: options.temperature ?? 0.2,
    max_tokens: options.maxTokens ?? 1500,
  };

  if (options.tools && options.tools.length > 0) {
    payload.tools = options.tools;
    payload.tool_choice = options.toolChoice ?? "auto";
  }

  if (options.responseFormat) {
    payload.response_format = options.responseFormat;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000); // 30s timeout

  try {
    const res = await fetch(`${XAI_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${XAI_API_KEY}`,
        "X-Request-ID": `schoolmind-${Date.now()}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!res.ok) {
      const errorBody = await res.json().catch(() => ({ message: "Unknown error" }));
      throw new GrokClientError(
        res.status,
        errorBody,
        `xAI Grok API error ${res.status}: ${JSON.stringify(errorBody)}`
      );
    }

    return (await res.json()) as GrokResponse;
  } catch (err: unknown) {
    clearTimeout(timeout);
    if (err instanceof GrokClientError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new GrokClientError(408, {}, "Permintaan ke xAI Grok API melebihi batas waktu 30 detik.");
    }
    throw new GrokClientError(500, {}, `Gagal terhubung ke xAI Grok API: ${err instanceof Error ? err.message : "unknown"}`);
  }
}

/**
 * Streaming version — returns a ReadableStream for server-sent events
 */
export async function callGrokStreamingAPI(options: Omit<GrokRequestOptions, "stream">): Promise<Response> {
  if (!XAI_API_KEY || XAI_API_KEY === "xai-demo-key-replace-with-real-key") {
    throw new GrokClientError(401, {}, "XAI_API_KEY not configured.");
  }

  const payload: Record<string, unknown> = {
    model: XAI_MODEL,
    messages: options.messages,
    temperature: options.temperature ?? 0.3,
    max_tokens: options.maxTokens ?? 1200,
    stream: true,
  };

  return fetch(`${XAI_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${XAI_API_KEY}`,
    },
    body: JSON.stringify(payload),
  });
}
