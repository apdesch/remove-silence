import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { APIRequestContext } from "@playwright/test";

const FIXTURE_DIRECTORY = join("test-results", "fixtures");

const createSample = (name: string) => {
  const path = join(FIXTURE_DIRECTORY, name);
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
    path
  ]);
  return readFileSync(path);
};

const uploadSample = async (request: APIRequestContext, name: string) => {
  const response = await request.post("/api/media", {
    data: createSample(name),
    headers: { "x-file-name": name }
  });
  const media = await response.json();
  return media as {
    id: string;
    sizeBytes: number;
    info: { durationSeconds: number };
  };
};

export { createSample, uploadSample };
