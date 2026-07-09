import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// Unit tests run in Node (server actions + utilities only — no components, so no
// DOM). The `@` alias is mapped explicitly (not via vite-tsconfig-paths) because
// the test files are excluded from tsconfig, and the plugin only remaps imports
// in files tsconfig includes.
const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": root,
    },
  },
  test: {
    environment: "node",
    include: ["**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["actions/**", "lib/**"],
      exclude: ["lib/supabase/**", "lib/mock-data.ts"],
    },
  },
});
