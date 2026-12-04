import { defineConfig, devices } from "@playwright/test";

import e2eMediaRoot from "./tests/e2e/e2eMediaRoot";

const port = 3100;
const baseUrl = `http://127.0.0.1:${port}`;
const isCI = Boolean(process.env.CI);

// The fixtures are tones, so the tests play them muted: Chromium by its own
// switch (headless already is, a headed debug run isn't), WebKit through
// the silent sound card globalSetup adds.
const mutedChromium = { args: ["--mute-audio"] };
const mutedWebKit = {
  env: { ...process.env, PULSE_SINK: "remove-silence-tests" },
};

const config = defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/globalSetup.ts",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  use: {
    baseURL: baseUrl,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "desktop-chromium",
      use: { ...devices["Desktop Chrome"], launchOptions: mutedChromium },
    },
    {
      name: "mobile-pixel",
      use: { ...devices["Pixel 7"], launchOptions: mutedChromium },
    },
    // WebKit is the heaviest browser here; with fewer at once, its timing
    // stays close to a real phone's instead of a starved one's. Its Linux
    // build still misses a beat now and then under a full verify, so a test
    // gets a second try; a real regression fails both.
    {
      name: "mobile-iphone",
      use: { ...devices["iPhone 15"], launchOptions: mutedWebKit },
      workers: 3,
      retries: 1,
    },
  ],
  webServer: {
    command: `pnpm build && pnpm exec next start -H 127.0.0.1 -p ${port}`,
    url: baseUrl,
    reuseExistingServer: !isCI,
    env: {
      MAX_UPLOAD_BYTES: String(5 * 1024 * 1024),
      mediaRoot: e2eMediaRoot,
    },
    timeout: 180_000,
  },
});

export default config;
