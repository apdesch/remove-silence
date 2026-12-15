import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import fixturePath from "../../scripts/fixturePath";

const notMedia = {
  name: "notes.txt",
  mimeType: "text/plain",
  buffer: Buffer.from("not a media file"),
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
  await page.getByLabel("Choose file").setInputFiles(notMedia);
  const panel = page.getByRole("main");
  await expect(panel.getByRole("alert")).toHaveText(
    "That file isn't an audio or video file this app can read.",
  );
  await expect(page.getByRole("button", { name: "Close file" }))
    .toHaveCount(0);
});

test("Cancel stops an upload and leaves no error", async ({ page }) => {
  // Hold the upload open so it can be canceled mid-way.
  await page.route("**/api/media", () => new Promise(() => undefined));
  await page.goto("/");
  const chooser = page.getByLabel("Choose file");
  await chooser.setInputFiles(fixturePath("tone-silence.wav"));
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("Drop an audio or video file")).toBeVisible();
  const panel = page.getByRole("main");
  await expect(panel.getByRole("alert")).toHaveCount(0);
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await chooser.setInputFiles(fixturePath("tone-silence.wav"));
  const header = page.getByRole("banner");
  await expect(header.getByText("tone-silence.wav")).toBeVisible();
});

test("Blackmagic RAW explains the way forward without uploading", async ({
  page,
}) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/media")) uploads.push(request.method());
  });
  await page.goto("/");
  await page.getByLabel("Choose file").setInputFiles({
    name: "interview.braw",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("camera raw"),
  });
  const panel = page.getByRole("main");
  await expect(panel.getByRole("alert")).toHaveText(
    "interview.braw can’t be opened here. Blackmagic RAW needs Blackmagic’s "
      + "own software. Export a ProRes or H.264 copy from DaVinci Resolve, "
      + "then add that file.",
  );
  expect(uploads).toEqual([]);
});

const answerNoAudio = (page: Page) => {
  return page.route("**/api/media", (route) => {
    return route.fulfill({ status: 422, json: { error: "no-audio" } });
  });
};

test("a video with no sound opens a dialog with the slow-motion hint", async ({
  page,
}) => {
  await answerNoAudio(page);
  await page.goto("/");
  await page.getByLabel("Choose file").setInputFiles(
    fixturePath("tone-silence.mp4"),
  );
  const dialog = page.getByRole("dialog", { name: "This video has no sound" });
  await expect(dialog).toContainText(
    "Slow-motion clips often record no sound.",
  );
  const panel = page.getByRole("main");
  await expect(panel.getByRole("alert")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Drop an audio or video file")).toBeVisible();
});

test("Choose another file in the no-sound dialog opens the picker", async ({
  page,
}) => {
  // Playwright needs a moment to start listening, so it starts first.
  const chooser = page.waitForEvent("filechooser");
  await answerNoAudio(page);
  await page.goto("/");
  await page.getByLabel("Choose file").setInputFiles(
    fixturePath("tone-silence.mp4"),
  );
  const dialog = page.getByRole("dialog", { name: "This video has no sound" });
  await dialog.getByText("Choose another file").click();
  await chooser;
});

test("a file dropped anywhere on the empty screen opens", async ({ page }) => {
  await page.goto("/");
  const transfer = await page.evaluateHandle(() => {
    const data = new DataTransfer();
    data.items.add(new File(["not a media file"], "notes.txt"));
    return data;
  });
  const workspace = page.getByRole("main");
  const panel = page.locator("[data-dragging]");
  // The page may not take drops until it has hydrated, so drag until it does.
  await expect(async () => {
    await workspace.dispatchEvent("dragover", { dataTransfer: transfer });
    await expect(panel).toHaveAttribute("data-dragging", "true", {
      timeout: 500,
    });
  }).toPass();
  await workspace.dispatchEvent("drop", { dataTransfer: transfer });
  await expect(panel).toHaveAttribute("data-dragging", "false");
  await expect(workspace.getByRole("alert")).toHaveText(
    "That file isn't an audio or video file this app can read.",
  );
});
