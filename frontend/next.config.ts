import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Backend API proxy - geliştirme sırasında CORS sorununu önler
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:3001/api/:path*",
      },
    ];
  },
};

export default nextConfig;
