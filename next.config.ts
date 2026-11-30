import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ── Performance optimizations ──────────────────────────────────────────────
  cacheComponents: true,
  partialPrefetching: true,

  // ── Turbopack configuration ────────────────────────────────────────────────
  turbopack: {
    // Fix: suppress "package-lock.json ignored" warning when project dir
    // is inside a parent directory that has its own package-lock.json.
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  // ── Security: HTTP response headers ───────────────────────────────────────
  // These headers are added at the CDN/server level for every response.
  // The proxy.ts also adds them per-request for defense-in-depth.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-DNS-Prefetch-Control", value: "on" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },

  // ── Image domains ──────────────────────────────────────────────────────────
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.cloudinary.com" },
      { protocol: "https", hostname: "**.githubusercontent.com" },
      { protocol: "https", hostname: "ui-avatars.com" },
    ],
  },

  // ── Experimental features ──────────────────────────────────────────────────
  experimental: {
    // ppr: true, // Partial Pre-rendering — enable when stable
  },
};

export default nextConfig;
