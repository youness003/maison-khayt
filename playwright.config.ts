import { randomBytes } from "node:crypto";

import { defineConfig } from "@playwright/test";

import { hashPassword } from "./src/lib/password";
import { ADMIN, CRON_SECRET, PORT } from "./tests/e2e/fixtures";
import { testDatabaseUrl } from "./tests/test-db";

export default (async () =>
  defineConfig({
    testDir: "tests/e2e",
    globalSetup: "./tests/e2e/global-setup.ts",
    fullyParallel: true,
    workers: 8,
    timeout: 45_000,
    expect: { timeout: 10_000 },
    reporter: [["list"]],
    use: {
      baseURL: `http://localhost:${PORT}`,
      viewport: { width: 1440, height: 900 },
      locale: "fr-FR",
      trace: "retain-on-failure",
      screenshot: "only-on-failure",
    },
    webServer: {
      // La version de production, sur la base de test. Lancer « npm run build » avant.
      command: `npx next start -p ${PORT}`,
      url: `http://localhost:${PORT}/robots.txt`,
      reuseExistingServer: false,
      env: {
        DATABASE_URL: testDatabaseUrl("E2E_DATABASE_URL"),
        ADMIN_EMAIL: ADMIN.email,
        ADMIN_PASSWORD_HASH: await hashPassword(ADMIN.password),
        SESSION_SECRET: randomBytes(32).toString("base64url"),
        CRON_SECRET,
      },
    },
  }))();
