import type { NextConfig } from "next";
import packageJson from "./package.json";

// The deployed backend, used by production builds when BACKEND_URL is not set
const HOSTED_BACKEND = "https://monetra-backend-nrgh.onrender.com";

const nextConfig: NextConfig = {
  // The app version shown in Settings and on the login page comes from package.json
  env: {
    NEXT_PUBLIC_APP_VERSION: packageJson.version,
  },
  // Lets the dev server be opened through a VS Code forwarded port (needed to test on a phone)
  allowedDevOrigins: ["**.devtunnels.ms"],
  // The app calls /api/... on its own address, and those requests are passed on
  // to the backend. The browser then only ever talks to this app's address, so
  // there are no cross-site (CORS) problems, also through a forwarded port.
  // BACKEND_URL in .env (or in the host's settings) says where the backend is;
  // a production build without it uses the hosted backend.
  async rewrites() {
    const backend =
      process.env.BACKEND_URL ||
      (process.env.NODE_ENV === "production" ? HOSTED_BACKEND : undefined);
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
