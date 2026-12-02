import { NextRequest, NextResponse } from "next/server";

export type ParseBodyResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; response: NextResponse };

/**
 * Safely parses JSON request body, returning 400 Bad Request on malformed JSON
 * or empty body instead of crashing with a 500 Internal Server Error.
 */
export async function parseJsonBody<T = unknown>(req: NextRequest): Promise<ParseBodyResult<T>> {
  try {
    const text = await req.text();
    if (!text || text.trim().length === 0) {
      return {
        ok: false,
        response: NextResponse.json(
          { success: false, error: "Request body JSON tidak boleh kosong." },
          { status: 400 }
        ),
      };
    }
    const parsed = JSON.parse(text) as T;
    return { ok: true, data: parsed };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: "Format JSON pada body permintaan tidak valid." },
        { status: 400 }
      ),
    };
  }
}

/**
 * Converts URLSearchParams to a clean record omitting empty strings so Zod optional
 * coercion works accurately without coercing "" into 0 or invalid enum.
 */
export function extractQueryParams(req: NextRequest): Record<string, string> {
  const { searchParams } = new URL(req.url);
  const clean: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    const trimmed = value.trim();
    if (trimmed.length > 0) {
      clean[key] = trimmed;
    }
  });
  return clean;
}
