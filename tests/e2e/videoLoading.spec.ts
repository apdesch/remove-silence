import { expect, test } from "@playwright/test";

import openFixture from "./openFixture";

// Safari on iPhone loads nothing for a video until a gesture asks, so here
// the video's stream never answers, standing in for a video not loaded yet.
test("before the video loads, it shows its first frame and seeks", async ({
  page,
}) => {
  await page.route(/\/api\/media\/[0-9a-f-]{36}$/, async (route) => {
    if (route.request().method() !== "GET") await route.continue();
  });
  await openFixture(page, { name: "tone-silence.mp4", silenceCount: 2 });
  const video = page.locator("video").first();
  const poster = await video.getAttribute("poster");
  expect(poster).toMatch(/\/poster$/);
  const image = await page.request.get(poster ?? "");
  expect(image.headers()["content-type"]).toBe("image/jpeg");

  const timecode = page.getByLabel("Current timecode");
  const before = await timecode.textContent();
  const scroller = page.locator("[data-timeline-scroller]");
  const box = await scroller.boundingBox();
  if (!box) throw new Error("the timeline is not visible");
  await page.mouse.click(box.x + box.width / 2, box.y + 16);
  await expect(timecode).not.toHaveText(before ?? "");
  await expect(video).not.toHaveAttribute("poster");
});
