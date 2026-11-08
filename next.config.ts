import type { NextConfig } from "next";

// O site não deve aparecer em buscadores (só acessa quem tem o link).
// Header em TODAS as respostas, inclusive imagens e APIs, que não têm meta tag.
const X_ROBOTS_TAG = "noindex, nofollow, noarchive, nosnippet, noimageindex";

const nextConfig: NextConfig = {
  reactCompiler: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: X_ROBOTS_TAG }],
      },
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
