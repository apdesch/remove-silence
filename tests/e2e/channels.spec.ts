import { expect, test, type Page } from "@playwright/test";
import uploadFixture from "./uploadFixture";
import openFixture from "./openFixture";


const timeline = (page: Page) => page.getByRole("region", { name: "Timeline" });

test("a mono file is labelled mono", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.wav", width: 1280 });
  await expect(timeline(page).getByText("Mono", { exact: true })).toBeVisible();
});

test("a stereo file is labelled stereo", async ({ page }) => {
  await openFixture(page, { name: "tone-silence-stereo.wav", width: 1280 });
  const badge = timeline(page).getByText("Stereo", { exact: true });
  await expect(badge).toBeVisible();
  const silences = timeline(page).getByRole("button", { name: /^Silence/ });
  await expect(silences).toHaveCount(3);
});

test("the PCM route sends both sides when asked", async ({ request }) => {
  const media = await uploadFixture(request, "tone-silence-stereo.wav");
  const mono = await request.get(`/api/media/${media.id}/pcm`);
  const stereo = await request.get(`/api/media/${media.id}/pcm?channels=2`);
  expect(stereo.headers()["x-channels"]).toBe("2");
  const stereoBytes = (await stereo.body()).byteLength;
  const ratio = stereoBytes / (await mono.body()).byteLength;
  expect(ratio).toBeCloseTo(2, 2);
});
