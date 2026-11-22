import { expect, test } from "@playwright/test";
import { createSample } from "./fixtures";

test.describe("POST /api/media", () => {
  test("stores a media file and returns its details", async ({ request }) => {
    const response = await request.post("/api/media", {
      data: createSample("upload-sample.mp4"),
      headers: { "x-file-name": encodeURIComponent("take 1.mp4") }
    });
    expect(response.status()).toBe(201);
    expect(await response.json()).toMatchObject({
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      fileName: "take 1.mp4",
      info: {
        video: {
          frameRate: {
            numerator: 25,
            denominator: 1
          }
        }
      }
    });
  });

  test("rejects files that are not media", async ({ request }) => {
    const data = Buffer.from("just some text");
    const response = await request.post("/api/media", { data });
    expect(response.status()).toBe(415);
    expect(await response.json()).toEqual({
      error: "unreadable",
      message: "That file isn't an audio or video file this app can read."
    });
  });

  test("rejects uploads over the size limit", async ({ request }) => {
    const data = Buffer.alloc(6 * 1024 * 1024);
    const response = await request.post("/api/media", { data });
    expect(response.status()).toBe(413);
  });

  test("rejects uploads from other origins", async ({ request }) => {
    const response = await request.post("/api/media", {
      data: Buffer.from("x"),
      headers: { origin: "https://evil.example" }
    });
    expect(response.status()).toBe(403);
  });
});
