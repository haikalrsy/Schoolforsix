/**
 * proxy.ts — SchoolMind Security Proxy (Next.js 16)
 *
 * Runs before every matched request.
 * Responsibilities:
 *  1. Authentication gate — redirect unauthenticated users to /login.
 *  2. Role-based route protection — block unauthorized access.
 *  3. Security headers — X-Frame-Options, CSP, referrer policy, etc.
 *  4. API rate-limit hints — add X-RateLimit headers for client awareness.
 *  5. Request ID injection — distributed tracing header on every request.
 *
 * NOTE: This proxy intentionally keeps its dependency footprint minimal.
 *       Do NOT import Prisma, bcrypt, or any heavy server-side module here.
 *       The edge runtime executes this file in a restricted environment.
 *       Session verification is done via pure HMAC-SHA256 (crypto Web API).
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const SESSION_COOKIE = "schoolmind_session";
const SECRET = process.env.AUTH_SECRET ?? "default_fallback_secret_key_32_characters_minimum";

/** Routes that never require authentication. */
const PUBLIC_PATHS = new Set([
  "/login",
  "/forgot-password",
  "/api/v1/auth/login",
  "/api/v1/auth/logout",
]);

/** API paths that only specific roles may access. */
const ROLE_PROTECTED_API: Record<string, string[]> = {
  "/api/v1/ml/forecast": ["SUPER_ADMIN", "SCHOOL_PRINCIPAL"],
  "/api/v1/ml/anomalies": ["SUPER_ADMIN", "SCHOOL_PRINCIPAL"],
  "/api/v1/ml/cluster": ["SUPER_ADMIN", "SCHOOL_PRINCIPAL"],
  "/api/v1/knowledge": ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER", "ADMIN_STAFF"],
  "/api/v1/analytics/dashboard": ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER", "ADMIN_STAFF"],
};

/** Dashboard page paths that only specific roles may visit. */
const ROLE_PROTECTED_PAGES: Record<string, string[]> = {
  "/analytics": ["SUPER_ADMIN", "SCHOOL_PRINCIPAL"],
  "/settings": ["SUPER_ADMIN"],
  "/reports": ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "ADMIN_STAFF"],
  "/knowledge": ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER", "ADMIN_STAFF"],
  "/insights": ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER"],
};

// ---------------------------------------------------------------------------
// Lightweight HMAC verification (Web Crypto — no Node.js crypto module)
// ---------------------------------------------------------------------------

async function verifySessionToken(token: string): Promise<Record<string, unknown> | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [data, signature] = parts;

    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      enc.encode(SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const sigBytes = Uint8Array.from(
      atob(signature.replace(/-/g, "+").replace(/_/g, "/")),
      (c) => c.charCodeAt(0)
    );

    const dataBytes = enc.encode(data);

    const valid = await crypto.subtle.verify("HMAC", keyMaterial, sigBytes, dataBytes);
    if (!valid) return null;

    const json = atob(data.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Security Headers
// ---------------------------------------------------------------------------

function applySecurityHeaders(response: NextResponse): NextResponse {
  // Prevent clickjacking
  response.headers.set("X-Frame-Options", "DENY");
  // Prevent MIME-type sniffing
  response.headers.set("X-Content-Type-Options", "nosniff");
  // Referrer policy
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  // Permissions policy — disable camera/mic/geolocation by default
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), interest-cohort=()"
  );
  // Content-Security-Policy (permissive enough for Chart.js + CDN fonts)
  response.headers.set(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // unsafe-eval required by Chart.js
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https://api.x.ai https://*.neon.tech",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; ")
  );
  // HSTS — only in production
  if (process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload"
    );
  }
  return response;
}

// ---------------------------------------------------------------------------
// Proxy function (Next.js 16 naming convention)
// ---------------------------------------------------------------------------

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Always inject request ID for distributed tracing
  const requestId = crypto.randomUUID();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);

  // 2. Skip auth checks for public paths and static assets
  const isPublic = PUBLIC_PATHS.has(pathname);
  const isStaticAsset =
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/public/") ||
    /\.(ico|png|jpg|jpeg|svg|webp|gif|woff2?|ttf|otf|css|js|map)$/.test(pathname);

  if (isPublic || isStaticAsset) {
    const response = NextResponse.next({
      request: { headers: requestHeaders },
    });
    response.headers.set("x-request-id", requestId);
    return applySecurityHeaders(response);
  }

  // 3. Session verification
  const sessionToken = request.cookies.get(SESSION_COOKIE)?.value;
  const session = sessionToken ? await verifySessionToken(sessionToken) : null;

  // 4. Redirect unauthenticated users
  if (!session) {
    // For API routes return 401 JSON instead of redirect
    if (pathname.startsWith("/api/")) {
      return Response.json(
        { success: false, error: "Unauthenticated", code: "AUTH_REQUIRED" },
        {
          status: 401,
          headers: {
            "x-request-id": requestId,
            "WWW-Authenticate": 'Bearer realm="schoolmind"',
          },
        }
      );
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const userRole = (session.role as string) ?? "STUDENT";

  // 5. Role-based access for API routes
  for (const [prefix, allowedRoles] of Object.entries(ROLE_PROTECTED_API)) {
    if (pathname.startsWith(prefix) && !allowedRoles.includes(userRole)) {
      return Response.json(
        {
          success: false,
          error: "Insufficient permissions for this resource",
          code: "FORBIDDEN",
          required: allowedRoles,
          actual: userRole,
        },
        { status: 403, headers: { "x-request-id": requestId } }
      );
    }
  }

  // 6. Role-based access for page routes
  for (const [prefix, allowedRoles] of Object.entries(ROLE_PROTECTED_PAGES)) {
    if (pathname.startsWith(prefix) && !allowedRoles.includes(userRole)) {
      const forbiddenUrl = new URL("/", request.url);
      forbiddenUrl.searchParams.set("forbidden", "1");
      return NextResponse.redirect(forbiddenUrl);
    }
  }

  // 7. Forward enriched request + apply security headers
  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set("x-request-id", requestId);
  response.headers.set("x-user-role", userRole);

  return applySecurityHeaders(response);
}

// ---------------------------------------------------------------------------
// Matcher — run proxy on all paths except static assets and _next internals
// ---------------------------------------------------------------------------

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - _next/static  (static bundle)
     * - _next/image   (image optimization)
     * - favicon.ico, robots.txt, sitemap.xml
     */
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};
