import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: ["127.0.0.1"],
  // Live SQLite APIs — not a static cache-components surface
  cacheComponents: false,
  serverExternalPackages: [],
  async rewrites() {
    // Serve Roland's static UX at /prototype/ without an App Router collision.
    return [
      { source: "/prototype", destination: "/prototype/index.html" },
      { source: "/prototype/", destination: "/prototype/index.html" },
    ];
  },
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
