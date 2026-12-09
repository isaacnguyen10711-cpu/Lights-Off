import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
  },
  cacheComponents: true,
  partialPrefetching: true,
  // on vercel, send /api calls to the azure backend so the browser only ever talks to one site.
  // BACKEND_URL is only set on vercel, so locally nothing changes
  async rewrites() {
    if (!process.env.BACKEND_URL) {
      return [];
    }
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.BACKEND_URL}/api/:path*`,
      },
      // google and facebook send the user back here after login, so pass it to azure too
      {
        source: "/signin-google",
        destination: `${process.env.BACKEND_URL}/signin-google`,
      },
      {
        source: "/signin-facebook",
        destination: `${process.env.BACKEND_URL}/signin-facebook`,
      },
    ];
  },
};

export default nextConfig;
