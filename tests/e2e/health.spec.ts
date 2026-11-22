import { expect, test } from "@playwright/test";

test("health reports ffmpeg as ready", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ isReady: true });
});
