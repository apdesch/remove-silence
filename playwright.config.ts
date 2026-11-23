import { defineConfig, devices } from "@playwright/test";
import E2E_MEDIA_ROOT from "./tests/e2e/mediaRoot";

const PORT = 3100;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const isCI = Boolean(process.env.CI);

const config = defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/globalSetup.ts",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry"
  },
  projects: [
    {
      name: "desktop-chromium",
      use: { ...devices["Desktop Chrome"] }
    },
    {
      name: "mobile-pixel",
      use: { ...devices["Pixel 7"] }
    }
  ],
  webServer: {
    command: `pnpm build && pnpm exec next start -H 127.0.0.1 -p ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !isCI,
    env: {
      MAX_UPLOAD_BYTES: String(5 * 1024 * 1024),
      MEDIA_ROOT: E2E_MEDIA_ROOT
    },
    timeout: 180_000
  }
});

export default config;
