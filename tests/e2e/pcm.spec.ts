import { expect, test } from "@playwright/test";

import uploadFixture from "./uploadFixture";

const rootMeanSquare = (samples: Float32Array) => {
  const sum = samples.reduce((total, sample) => total + sample * sample, 0);
  return Math.sqrt(sum / samples.length);
};

test.describe("GET /api/media/:id/pcm", () => {
  test("returns the whole file as 16 kHz mono float audio", async ({
    request,
  }) => {
    const media = await uploadFixture(request, "tone-silence.mp4");
    const response = await request.get(`/api/media/${media.id}/pcm`);
    expect(response.status()).toBe(200);
    expect(response.headers()["x-sample-rate"]).toBe("16000");
    expect(response.headers()["x-sample-format"]).toBe("f32le");
    const body = await response.body();
    const samples = new Float32Array(
      body.buffer,
      body.byteOffset,
      body.byteLength / 4,
    );
    const expectedSamples = media.info.durationSeconds * 16_000;
    expect(samples.length / expectedSamples).toBeCloseTo(1, 1);
    expect(rootMeanSquare(samples)).toBeGreaterThan(0.05);
  });

  test("answers 404 for unknown media", async ({ request }) => {
    const unknown = "3f2b8c1e-9d4a-4b7e-8c2f-1a2b3c4d5e6f";
    const response = await request.get(`/api/media/${unknown}/pcm`);
    expect(response.status()).toBe(404);
  });
});
