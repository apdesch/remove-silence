import type { APIRequestContext } from "@playwright/test";

import readFixture from "./readFixture";

type UploadedMedia = {
  id: string;
  sizeBytes: number;
  info: { durationSeconds: number };
};

const uploadFixture = async (request: APIRequestContext, name: string) => {
  const response = await request.post("/api/media", {
    data: readFixture(name),
    headers: { "x-file-name": name },
  });
  const media: UploadedMedia = await response.json();
  return media;
};

export default uploadFixture;
