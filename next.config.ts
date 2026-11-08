import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

// O site não deve aparecer em buscadores (só acessa quem tem o link).
// Header em TODAS as respostas, inclusive imagens e APIs, que não têm meta tag.
const X_ROBOTS_TAG = "noindex, nofollow, noarchive, nosnippet, noimageindex";

const nextConfig: NextConfig = {
  reactCompiler: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Robots-Tag", value: X_ROBOTS_TAG },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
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

// Sentry: as opções de privacidade ficam em src/lib/sentry/privacidade.ts.
// Sem SENTRY_AUTH_TOKEN o build funciona, só não envia os source maps.
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  // não manda telemetria do build para o Sentry
  telemetry: false,
});
