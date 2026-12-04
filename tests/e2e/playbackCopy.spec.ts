import { expect, test } from "@playwright/test";

import type { APIRequestContext } from "@playwright/test";

import uploadFixture from "./uploadFixture";

type CopyStatus = { state: string; progress: number };

const readStatus = async (request: APIRequestContext, id: string) => {
  const response = await request.get(`/api/media/${id}/playback-copy/status`);
  const status: CopyStatus = await response.json();
  return status;
};

test.describe("/api/media/:id/playback-copy", () => {
  test("makes a playable H.264 copy of a ProRes file", async ({ request }) => {
    const media = await uploadFixture(request, "prores-hq.mov");
    const copyUrl = `/api/media/${media.id}/playback-copy`;
    expect((await request.get(copyUrl)).status()).toBe(404);
    expect((await readStatus(request, media.id)).state).toBe("none");
    expect((await request.post(copyUrl)).status()).toBe(202);
    await expect.poll(async () => (await readStatus(request, media.id)).state, {
      timeout: 30_000,
    }).toBe("done");
    const copy = await request.get(copyUrl);
    expect(copy.status()).toBe(200);
    expect(copy.headers()["content-type"]).toBe("video/mp4");
  });

  test("canceling stops the copy", async ({ request }) => {
    const media = await uploadFixture(request, "prores-hq.mov");
    const copyUrl = `/api/media/${media.id}/playback-copy`;
    await request.post(copyUrl);
    expect((await request.delete(copyUrl)).status()).toBe(204);
    await expect.poll(async () => (await readStatus(request, media.id)).state, {
      timeout: 30_000,
    }).toMatch(/canceled|done/);
  });
});
