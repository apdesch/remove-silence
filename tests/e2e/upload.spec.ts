import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const FIXTURE_DIRECTORY = join("test-results", "fixtures");
const SAMPLE_PATH = join(FIXTURE_DIRECTORY, "upload-sample.mp4");

const createSample = () => {
  mkdirSync(FIXTURE_DIRECTORY, { recursive: true });
  execFileSync("ffmpeg", [
    "-y",
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "testsrc=size=160x90:rate=25:duration=1",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=440:duration=1",
    "-shortest",
    SAMPLE_PATH
  ]);
  return readFileSync(SAMPLE_PATH);
};

test.describe("POST /api/media", () => {
  test("stores a media file and returns its details", async ({ request }) => {
    const response = await request.post("/api/media", {
      data: createSample(),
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
