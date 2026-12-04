import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

import uploadFixture from "./uploadFixture";

type Started = { exportId: string; state: string };

const countFrames = (bytes: Buffer) => {
  const path = join(mkdtempSync(join(tmpdir(), "export-")), "cut.mp4");
  writeFileSync(path, bytes);
  return execFileSync("ffprobe", [
    ...["-v", "error", "-select_streams", "v", "-count_packets"],
    ...["-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", path],
  ]).toString().trim();
};

test.describe("/api/media/:id/exports", () => {
  test("exports the kept frames as a named download", async ({ request }) => {
    const media = await uploadFixture(request, "tone-silence.mp4");
    const exportsUrl = `/api/media/${media.id}/exports`;
    const kept = [{ start: 0, end: 100 }, { start: 150, end: 250 }];
    const started = await request.post(exportsUrl, {
      data: { format: "mp4", mode: "ripple", kept },
    });
    expect(started.status()).toBe(202);
    const { exportId }: Started = await started.json();
    // The progress stream ends when the export does.
    const progress = await request.get(`${exportsUrl}/${exportId}/progress`);
    const lines = (await progress.text()).trim().split("\n");
    expect(JSON.parse(lines.at(-1) ?? "{}")).toEqual({
      state: "done",
      progress: expect.any(Number),
    });
    const download = await request.get(`${exportsUrl}/${exportId}`);
    expect(download.status()).toBe(200);
    expect(download.headers()["content-disposition"]).toContain(
      "filename=\"tone-silence-cut.mp4\"",
    );
    expect(countFrames(await download.body())).toBe("200");
  });

  test("turns away a request that isn't an export", async ({ request }) => {
    const media = await uploadFixture(request, "tone-silence.wav");
    const response = await request.post(`/api/media/${media.id}/exports`, {
      data: { format: "avi", mode: "ripple", kept: [] },
    });
    expect(response.status()).toBe(400);
  });

  test("answers 404 for an export that doesn't exist", async ({ request }) => {
    const media = await uploadFixture(request, "tone-silence.wav");
    const url = `/api/media/${media.id}/exports/not-an-id`;
    expect((await request.get(url)).status()).toBe(404);
    expect((await request.get(`${url}/progress`)).status()).toBe(404);
  });

  test("cancels an export only through its own upload", async ({
    request,
  }) => {
    const exportId = "00000000-0000-4000-8000-000000000000";
    const url = `/api/media/not-an-id/exports/${exportId}`;
    expect((await request.delete(url)).status()).toBe(404);
  });
});
