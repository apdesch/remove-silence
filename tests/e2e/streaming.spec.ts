import { expect, test } from "@playwright/test";

import uploadFixture from "./uploadFixture";

test.describe("GET /api/media/:id", () => {
  test("streams the whole file", async ({ request }) => {
    const media = await uploadFixture(request, "tone-silence.mp4");
    const response = await request.get(`/api/media/${media.id}`);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("video/mp4");
    expect(response.headers()["accept-ranges"]).toBe("bytes");
    expect((await response.body()).length).toBe(media.sizeBytes);
  });

  test("streams a byte range for seeking", async ({ request }) => {
    const media = await uploadFixture(request, "tone-silence.mp4");
    const headers = { range: "bytes=0-99" };
    const response = await request.get(`/api/media/${media.id}`, { headers });
    expect(response.status()).toBe(206);
    expect(response.headers()["content-range"]).toBe(
      `bytes 0-99/${media.sizeBytes}`,
    );
    expect((await response.body()).length).toBe(100);
  });

  test("rejects ranges past the end", async ({ request }) => {
    const media = await uploadFixture(request, "tone-silence.mp4");
    const headers = { range: `bytes=${media.sizeBytes}-` };
    const response = await request.get(`/api/media/${media.id}`, { headers });
    expect(response.status()).toBe(416);
  });

  test("answers 404 for unknown or malformed ids", async ({ request }) => {
    const unknown = "3f2b8c1e-9d4a-4b7e-8c2f-1a2b3c4d5e6f";
    expect((await request.get(`/api/media/${unknown}`)).status()).toBe(404);
    expect((await request.get("/api/media/..%2F..%2Fetc")).status()).toBe(404);
  });
});
