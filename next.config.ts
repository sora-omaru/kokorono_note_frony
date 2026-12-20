import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    if (process.env.NODE_ENV !== "development") return [];
    return [{
      source: "/login",
      has: [{ type: "host", value: "127\\.0\\.0\\.1" }],
      destination: "http://localhost:3000/login",
      permanent: false,
    }];
  },
  logging: {
    // コールバックURLの一時認証コードを開発ログへ出さない。
    incomingRequests: { ignore: [/\/oauth\/callback/] },
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
