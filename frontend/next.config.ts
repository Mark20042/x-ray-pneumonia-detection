import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Next 16 otherwise writes AGENTS.md notes into this folder on every dev start
  agentRules: false,
};

export default nextConfig;
