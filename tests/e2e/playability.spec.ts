import { expect, test } from "@playwright/test";
import openFixture from "./openFixture";

test("a ProRes upload says this browser can't play it", async ({ page }) => {
  await openFixture(page, { name: "prores-hq.mov" });
  const message = page.getByRole("status").filter({
    hasText: "This browser can’t play ProRes 422 HQ video.",
  });
  await expect(message).toBeVisible();
  await expect(message).toContainText("frame for frame");
});

test("an H.264 upload plays with no message", async ({ page }) => {
  await openFixture(page, { name: "reverse-420.mp4" });
  const video = page.locator("video");
  await expect.poll(() => video.evaluate((element) => {
    return element instanceof HTMLVideoElement ? element.videoWidth : 0;
  })).toBeGreaterThan(0);
  await expect(page.getByText("This browser can’t play")).toHaveCount(0);
});
