import { expect, test, type Page } from "@playwright/test";
import openFixture from "./openFixture";

const readVideoWidth = (page: Page) => {
  return page.locator("video").evaluate((element) => {
    return element instanceof HTMLVideoElement ? element.videoWidth : 0;
  });
};

test("a ProRes upload plays from a playback copy", async ({ page }) => {
  await openFixture(page, { name: "prores-hq.mov" });
  await expect.poll(() => readVideoWidth(page), { timeout: 30_000 })
    .toBeGreaterThan(0);
  const source = await page.locator("video").evaluate((element) => {
    return element instanceof HTMLVideoElement ? element.currentSrc : "";
  });
  expect(source).toContain("/playback-copy");
  await expect(page.getByText("Making a playback copy")).toHaveCount(0);
});

test("the stage shows the copy's progress", async ({ page }) => {
  await page.route("**/playback-copy/status", (route) => {
    return route.fulfill({ json: { state: "running", progress: 0.42 } });
  });
  await page.route("**/playback-copy", (route) => {
    return route.fulfill({ json: { state: "running", progress: 0.42 } });
  });
  await openFixture(page, { name: "prores-hq.mov" });
  const message = page.getByRole("status").filter({
    hasText: "Making a playback copy",
  });
  const bar = message.getByRole("progressbar", {
    name: "Playback copy progress",
  });
  await expect(bar).toHaveAttribute("aria-valuenow", "42");
  await expect(message).toContainText(
    "This browser can’t play ProRes 422 HQ video.",
  );
  await expect(message.getByRole("button", { name: "Cancel" })).toBeVisible();
});

test("a failed copy offers Try again", async ({ page }) => {
  await page.route("**/playback-copy", (route) => {
    const isStart = route.request().method() === "POST";
    if (!isStart) return route.fallback();
    return route.fulfill({ json: { state: "failed", progress: 0 } });
  });
  await openFixture(page, { name: "prores-hq.mov" });
  await expect(page.getByText(
    "The playback copy couldn’t be made. Your original file wasn’t changed.",
  )).toBeVisible();
  await page.unroute("**/playback-copy");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect.poll(() => readVideoWidth(page), { timeout: 30_000 })
    .toBeGreaterThan(0);
});

test("an H.264 upload plays with no message", async ({ page }) => {
  await openFixture(page, { name: "reverse-420.mp4" });
  await expect.poll(() => readVideoWidth(page)).toBeGreaterThan(0);
  await expect(page.getByText("This browser can’t play")).toHaveCount(0);
  const source = await page.locator("video").getAttribute("src");
  expect(source).not.toContain("playback-copy");
});
