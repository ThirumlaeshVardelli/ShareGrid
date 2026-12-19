import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  experimental: { proxyClientMaxBodySize: "28mb" },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination:
          (process.env.API_ORIGIN || "http://127.0.0.1:8080") +
          "/api/v1/:path*",
      },
    ];
  },
};
export default config;
