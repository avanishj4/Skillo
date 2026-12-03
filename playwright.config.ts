import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: "http://localhost:3006",
    channel: process.env.CI ? undefined : "chrome",
    headless: true,
  },
  webServer: {
    command: "npx next start -p 3006",
    url: "http://localhost:3006",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
