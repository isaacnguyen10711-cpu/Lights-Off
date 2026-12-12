import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
  },
  cacheComponents: true,
  partialPrefetching: true,
  // the docker build makes a small server.js that runs without node_modules. vercel builds its own way
  output: process.env.STANDALONE ? "standalone" : undefined,
};

export default nextConfig;
