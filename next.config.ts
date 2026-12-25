import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keeps the dev server from writing files into the project
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
