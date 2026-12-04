import { expect, test } from "@playwright/test";

import uploadFixture from "./uploadFixture";

const readHeader = (bytes: Buffer) => {
  const length = bytes.readUInt32LE(0);
  const header: { count: number; codecName: string } = JSON.parse(
    bytes.subarray(8, 8 + length).toString("utf8"),
  );
  return header;
};

test.describe("GET /api/media/:id/video-index", () => {
  test("indexes every frame of a video", async ({ request }) => {
    const media = await uploadFixture(request, "tone-silence.mp4");
    const response = await request.get(`/api/media/${media.id}/video-index`);
    expect(response.status()).toBe(200);
    const header = readHeader(await response.body());
    expect(header.codecName).toBe("h264");
    // 10.9 s at 25 fps.
    expect(header.count).toBe(272);
  });

  test("answers 404 for an audio-only file", async ({ request }) => {
    const media = await uploadFixture(request, "tone-silence.wav");
    const response = await request.get(`/api/media/${media.id}/video-index`);
    expect(response.status()).toBe(404);
  });
});
