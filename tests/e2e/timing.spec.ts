import { expect, test } from "@playwright/test";

import openFixture from "./openFixture";
import uploadFixture from "./uploadFixture";

// The fixture's container claims 10.944 s, but ffmpeg decodes exactly
// 10.900 s: the rest is MP3 encoder padding.
const decodedMp3Seconds = 10.9;

test("an MP3 is as long as its decoded audio, on every upload", async ({
  request,
}) => {
  const lengths = [];
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const media = await uploadFixture(request, "tone-silence.mp3");
    lengths.push(media.info.durationSeconds);
  }
  expect(new Set(lengths).size).toBe(1);
  expect(lengths[0]).toBeCloseTo(decodedMp3Seconds, 6);
});

test("the audio route serves the decoded WAV with ranges", async ({
  request,
}) => {
  const media = await uploadFixture(request, "tone-silence.mp3");
  const full = await request.get(`/api/media/${media.id}/audio`);
  expect(full.status()).toBe(200);
  expect(full.headers()["content-type"]).toBe("audio/wav");
  const partial = await request.get(`/api/media/${media.id}/audio`, {
    headers: { range: "bytes=0-99" },
  });
  expect(partial.status()).toBe(206);
  expect((await partial.body()).byteLength).toBe(100);
});

test("a video is as long as its own frames", async ({ request }) => {
  const media = await uploadFixture(request, "tone-silence.mp4");
  expect(media.info.durationSeconds).toBe(272 / 25);
});


test("the end of an MP3 lands on its last exact step", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp3" });
  await page.getByRole("slider", { name: "Playhead position" }).focus();
  await page.keyboard.press("End");
  await expect(page.getByLabel("Current timecode")).toHaveText("0:00:10.89");
});
