import { expect, test } from "@playwright/test";

import uploadFixture from "./uploadFixture";

test.describe("DELETE /api/media/:id", () => {
  test("removes the media so it can no longer be streamed", async ({
    request,
  }) => {
    const media = await uploadFixture(request, "tone-silence.mp4");
    const deleted = await request.delete(`/api/media/${media.id}`);
    expect(deleted.status()).toBe(204);
    expect((await request.get(`/api/media/${media.id}`)).status()).toBe(404);
  });

  test("rejects malformed ids and other origins", async ({ request }) => {
    expect((await request.delete("/api/media/not-an-id")).status()).toBe(404);
    const unknown = "3f2b8c1e-9d4a-4b7e-8c2f-1a2b3c4d5e6f";
    const headers = { origin: "https://evil.example" };
    const url = `/api/media/${unknown}`;
    const crossOrigin = await request.delete(url, { headers });
    expect(crossOrigin.status()).toBe(403);
  });
});
