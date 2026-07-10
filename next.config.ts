import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  experimental: {
    // Raise the Server Action body cap so the CSV import can accept files up to
    // MAX_FILE_BYTES (8 MB, in lib/csv.ts). Keep these two in sync — the
    // framework rejects a larger body before the import action runs.
    serverActions: {
      bodySizeLimit: "8mb",
    },
  },
};

export default nextConfig;
