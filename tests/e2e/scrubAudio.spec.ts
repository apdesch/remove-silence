import { expect, test } from "@playwright/test";

import uploadFixture from "./uploadFixture";

test.describe("GET /api/media/:id/scrub", () => {
  test("serves 48 kHz stereo samples, four bytes each", async ({ request }) => {
    const media = await uploadFixture(request, "tone-silence.mp3");
    const response = await request.get(`/api/media/${media.id}/scrub`);
    expect(response.status()).toBe(200);
    expect(response.headers()["accept-ranges"]).toBe("bytes");
    const samples = Math.round(media.info.durationSeconds * 48_000);
    expect((await response.body()).length).toBe(samples * 4);
  });

  test("serves an exact sample range", async ({ request }) => {
    const media = await uploadFixture(request, "tone-silence.wav");
    const url = `/api/media/${media.id}/scrub`;
    const whole = await (await request.get(url)).body();
    // Samples 48,000 to 48,099: one second in, a hundred samples.
    const headers = { range: `bytes=${48_000 * 4}-${48_100 * 4 - 1}` };
    const response = await request.get(url, { headers });
    expect(response.status()).toBe(206);
    const part = await response.body();
    expect(part.equals(whole.subarray(48_000 * 4, 48_100 * 4))).toBe(true);
  });

  test("answers 404 for an unknown id", async ({ request }) => {
    const unknown = "3f2b8c1e-9d4a-4b7e-8c2f-1a2b3c4d5e6f";
    const response = await request.get(`/api/media/${unknown}/scrub`);
    expect(response.status()).toBe(404);
  });
});

test.describe("POST /api/media/:id/scrub", () => {
  test("prepares the samples ahead of time", async ({ request }) => {
    const media = await uploadFixture(request, "tone-silence.mp4");
    const url = `/api/media/${media.id}/scrub`;
    const readState = async () => {
      const status = await (await request.get(`${url}/status`)).json();
      return status.state;
    };
    expect(await readState()).toBe("none");
    expect((await request.post(url)).status()).toBe(202);
    await expect.poll(readState, { timeout: 30_000 }).toBe("done");
    expect((await request.get(url)).status()).toBe(200);
  });

  test("answers 404 for an unknown id", async ({ request }) => {
    const unknown = "3f2b8c1e-9d4a-4b7e-8c2f-1a2b3c4d5e6f";
    const url = `/api/media/${unknown}/scrub`;
    expect((await request.post(url)).status()).toBe(404);
    expect((await request.get(`${url}/status`)).status()).toBe(404);
  });
});
