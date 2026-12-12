import type { NextConfig } from "next";
import packageJson from "./package.json";

const nextConfig: NextConfig = {
  // The app version shown in Settings and on the login page comes from package.json
  env: {
    NEXT_PUBLIC_APP_VERSION: packageJson.version,
  },
  // Lets the dev server be opened through a VS Code forwarded port (needed to test on a phone)
  allowedDevOrigins: ["**.devtunnels.ms"],
  // When BACKEND_URL is set in .env, requests to /api/... are passed on to that
  // backend. The browser then only ever talks to this app's own address, so the
  // app also works through a forwarded port or tunnel.
  async rewrites() {
    const backend = process.env.BACKEND_URL;
    return backend ? [{ source: "/api/:path*", destination: `${backend}/api/:path*` }] : [];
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
