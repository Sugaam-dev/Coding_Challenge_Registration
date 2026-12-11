import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["indian-colleges"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
