import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3", "pdfkit", "docx", "mammoth", "pdfjs-dist"],
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/api/**": ["./src/lib/schema.sql"],
  },
};

export default nextConfig;
