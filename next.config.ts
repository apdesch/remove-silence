import type { NextConfig } from "next";

import buildSecurityHeaders from "./lib/security/buildSecurityHeaders";

// The app sends nothing anywhere (README, Privacy), so neither does Next.js.
process.env.NEXT_TELEMETRY_DISABLED = "1";

const isDevelopment = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  cacheComponents: true,
  reactCompiler: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  headers: async () => {
    return [{
      source: "/:path*",
      headers: [...buildSecurityHeaders(isDevelopment)],
    }];
  },
};

export default nextConfig;
