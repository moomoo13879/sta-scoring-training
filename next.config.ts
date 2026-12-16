import type { NextConfig } from "next";

// Cache Components is switched off on purpose: almost every page in this app
// depends on who is signed in, so plain request-time rendering is simpler to
// reason about and to hand over. See docs/decisions/ADR-0003-rendering.md.
const nextConfig: NextConfig = {
  // Training content files are read at request time, so ship them with the server code.
  outputFileTracingIncludes: { "/**": ["./content/**/*"] },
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
