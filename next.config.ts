import type { NextConfig } from "next";

function parseHostname(rawUrl?: string): string | undefined {
  if (!rawUrl || !rawUrl.trim()) return undefined;
  try {
    return new URL(rawUrl).hostname;
  } catch {
    return undefined;
  }
}

const r2PublicHost = parseHostname(process.env.R2_PUBLIC_URL);

const nextConfig: NextConfig = {
  // Produces a lean self-contained Node bundle for Bluehost VPS Docker builds (Linux)
  // while avoiding Windows symlink EPERM errors during local `pnpm build`.
  output:
    process.env.NEXT_OUTPUT_STANDALONE === "true" || process.platform !== "win32"
      ? "standalone"
      : undefined,

  serverExternalPackages: ["pg", "ioredis", "@react-pdf/renderer"],

  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      ...(r2PublicHost
        ? [
            {
              protocol: "https" as const,
              hostname: r2PublicHost,
            },
          ]
        : []),
      {
        protocol: "https",
        hostname: "**.r2.dev",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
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
};

export default nextConfig;
