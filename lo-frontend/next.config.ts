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
  // in docker compose, send /api calls to the backend container so the browser only talks to one site.
  // on vercel, vercel.json does this instead, and with no BACKEND_URL this does nothing
  async rewrites() {
    if (!process.env.BACKEND_URL) {
      return [];
    }
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.BACKEND_URL}/api/:path*`,
      },
      // google sends the user back here after login, so pass it to the backend too
      {
        source: "/signin-google",
        destination: `${process.env.BACKEND_URL}/signin-google`,
      },
    ];
  },
};

export default nextConfig;
