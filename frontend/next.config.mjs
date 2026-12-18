import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

const images = { unoptimized: true };
// Load route declarations through next-env.d.ts for the current Next.js phase.
const experimental = { strictRouteTypes: true };

/** @returns {import('next').NextConfig} */
export default function config(phase) {
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return {
      devIndicators: false,
      agentRules: false,
      experimental: { ...experimental, agentUpgrade: false },
      images,
      async redirects() {
        return [
          { source: "/titanic.html", destination: "/titanic", permanent: true },
          { source: "/sinbisaju.html", destination: "/persona/saju", permanent: true },
        ];
      },
      async rewrites() {
        return [
          { source: "/api/:path*", destination: "http://127.0.0.1:8080/api/:path*" },
        ];
      },
    };
  }

  return { output: "export", distDir: "dist", images, experimental };
}
