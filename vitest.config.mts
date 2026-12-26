import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    env: {
      SESSION_SECRET: "secret-de-test-sans-valeur-0123456789abcdef",
      ADMIN_EMAIL: "test@example.com",
      ADMIN_PASSWORD_HASH: "scrypt:sans-valeur",
    },
  },
});
