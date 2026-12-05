import type { NextConfig } from "next";
import path from "node:path";

const sqliteIncludes = [
  "./data/schools/schools.sqlite",
  "./data/schools/k12_warehouse.seed.sqlite",
  "./data/schools/k12_warehouse.sqlite",
];

const dataExcludes = [
  "./data/schools/**/*.csv",
  "./data/schools/**/*.pdf",
  "./data/schools/**/*.md",
  "./data/schools/docs/**",
  "./data/schools/context/**",
  "./data/schools/rules/**",
  "./data/schools/statewide/**",
  "./data/schools/energy_berdo/**",
  "./data/schools/capital_plan_history/**",
];

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  // Live SQLite APIs — not a static cache-components surface
  cacheComponents: false,
  serverExternalPackages: [],
  // Bundle only the SQLite databases the APIs open — not CSV/PDF mirrors.
  outputFileTracingIncludes: {
    "/*": sqliteIncludes,
    "/api/*": sqliteIncludes,
    "/api/**/*": sqliteIncludes,
    "/desk": sqliteIncludes,
  },
  outputFileTracingExcludes: {
    "/*": dataExcludes,
    "/api/*": dataExcludes,
    "/api/**/*": dataExcludes,
  },
  outputFileTracingRoot: path.join(__dirname),
  async rewrites() {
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
