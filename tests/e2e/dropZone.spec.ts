import { expect, test } from "@playwright/test";
import { fixturePath } from "../../scripts/makeFixtures";

const NOT_MEDIA = {
  name: "notes.txt",
  mimeType: "text/plain",
  buffer: Buffer.from("not a media file")
};

test("opening a media file shows its name", async ({ page }) => {
  await page.goto("/");
  const chooser = page.getByLabel("Choose file");
  await chooser.setInputFiles(fixturePath("tone-silence.mp4"));
  const header = page.getByRole("banner");
  await expect(header.getByText("tone-silence.mp4")).toBeVisible();
  await expect(page.getByText("Drop an audio or video file")).toBeHidden();
});

test("a file that isn't media shows a short message", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Choose file").setInputFiles(NOT_MEDIA);
  const video = page.getByRole("region", { name: "Video" });
  await expect(video.getByRole("alert")).toHaveText(
    "That file isn't an audio or video file this app can read."
  );
  await expect(page.getByText("No file open")).toBeVisible();
});
