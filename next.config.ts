import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep Prisma and bcryptjs external on the server bundle
  serverExternalPackages: ["@prisma/client", "bcryptjs"],
};

export default nextConfig;
