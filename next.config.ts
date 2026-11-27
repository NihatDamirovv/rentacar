import type { NextConfig } from "next";
const nextConfig: NextConfig = {
 output: "standalone",
 outputFileTracingExcludes: { "/*": ["./private/**/*", "./.env*", "./tests/**/*", "./docs/**/*"] },
 poweredByHeader: false,
 images: { dangerouslyAllowSVG: false, remotePatterns: [] },
 typescript: { ignoreBuildErrors: false },
 reactStrictMode: true,
 allowedDevOrigins: ["localhost"],
 async headers() { return [{ source: "/:path*", headers: [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
 ] }]; },
};
export default nextConfig;
