import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["mongoose", "bcryptjs"],
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
