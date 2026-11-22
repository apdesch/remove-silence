import { readFileSync } from "node:fs";
import type { APIRequestContext } from "@playwright/test";
import { fixturePath } from "../../scripts/makeFixtures";

type UploadedMedia = {
  id: string;
  sizeBytes: number;
  info: { durationSeconds: number };
};

const readFixture = (name: string) => readFileSync(fixturePath(name));

const uploadFixture = async (request: APIRequestContext, name: string) => {
  const response = await request.post("/api/media", {
    data: readFixture(name),
    headers: { "x-file-name": name }
  });
  return (await response.json()) as UploadedMedia;
};

export { readFixture, uploadFixture };
