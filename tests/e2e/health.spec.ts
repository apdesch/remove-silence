import { expect, test } from "@playwright/test";

import expectNoBrokenValues from "./expectNoBrokenValues";

test("health reports ffmpeg as ready", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ isReady: true });
});

test("the page explains when ffmpeg is missing", async ({ page }) => {
  await page.route("**/api/health", (route) => {
    return route.fulfill({
      json: { isReady: false, ffmpegVersion: null, ffprobeVersion: null },
    });
  });
  await page.goto("/");
  const heading = page.getByRole("heading", { name: /ffmpeg wasn’t found/ });
  await expect(heading).toBeVisible();
  await expect(page.getByText("pnpm setup:system")).toBeVisible();
  await expect(page.getByText("Choose file")).toHaveCount(0);
  await expectNoBrokenValues(page);
});

test("a failed health check leaves the app usable", async ({ page }) => {
  await page.route("**/api/health", (route) => route.abort());
  await page.goto("/");
  await expect(page.getByText("Choose file")).toBeVisible();
});
