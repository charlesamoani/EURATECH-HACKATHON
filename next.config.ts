import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is off: the app is client-first (localStorage) and the
  // simpler model avoids prerender errors around dates. See README Decisions.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  poweredByHeader: false,
};

export default nextConfig;
