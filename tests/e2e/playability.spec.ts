import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import fixturePath from "../../scripts/fixturePath";
import openFixture from "./openFixture";

const readVideoWidth = (page: Page) => {
  return page.locator("video").first().evaluate((element) => {
    return element instanceof HTMLVideoElement ? element.videoWidth : 0;
  });
};

test("a ProRes upload plays from a playback copy", async ({ page }) => {
  await openFixture(page, { name: "prores-hq.mov" });
  await expect.poll(() => readVideoWidth(page), { timeout: 30_000 })
    .toBeGreaterThan(0);
  const source = await page.locator("video").first().evaluate((element) => {
    return element instanceof HTMLVideoElement ? element.currentSrc : "";
  });
  expect(source).toContain("/playback-copy");
  await expect(page.getByText("Making a playback copy")).toHaveCount(0);
});

// WebKit's Linux build reads a ProRes header (so the check before upload
// says it plays) but can't decode it (so a copy is made anyway); Chrome
// agrees with itself, and Safari on Apple hardware plays ProRes.
const proResOnLinuxWebKit = "WebKit on Linux half-supports ProRes";

// The header shows the file only once the copy is done, so these start the
// upload themselves instead of waiting for it (openFixture does).
const chooseProRes = async (page: Page) => {
  await page.goto("/");
  await page.getByLabel("Choose file").setInputFiles(
    fixturePath("prores-hq.mov"),
  );
};

test("the copy's progress shows where the upload's did", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", proResOnLinuxWebKit);
  await page.route("**/playback-copy/status", (route) => {
    return route.fulfill({ json: { state: "running", progress: 0.42 } });
  });
  await page.route("**/playback-copy", (route) => {
    return route.fulfill({ json: { state: "running", progress: 0.42 } });
  });
  await chooseProRes(page);
  const message = page.getByRole("status").filter({
    hasText: "Making a playback copy",
  });
  const bar = message.getByRole("progressbar", {
    name: "Playback copy progress",
  });
  // The upload was step 1 of 2, so the copy's 42% is 71% of the whole.
  await expect(bar).toHaveAttribute("aria-valuenow", "71");
  await expect(message).toContainText(
    "This browser can’t play ProRes 422 HQ video.",
  );
  await expect(message.getByRole("button", { name: "Cancel" })).toBeVisible();
  // The workspace waits for the copy: nothing else has opened yet.
  await expect(page.getByRole("region", { name: "Timeline" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Close file" }))
    .toHaveCount(0);
});

test("a failed copy offers Try again, keeping the edits", async ({
  page,
}) => {
  await page.route("**/playback-copy", (route) => {
    const isStart = route.request().method() === "POST";
    if (!isStart) return route.fallback();
    return route.fulfill({ json: { state: "failed", progress: 0 } });
  });
  await openFixture(page, { name: "prores-hq.mov" });
  await expect(page.getByText(
    "The playback copy couldn’t be made. Your original file wasn’t changed.",
  )).toBeVisible();
  const skip = page.getByRole("button", { name: "Skip silences" });
  await skip.click();
  await expect(skip).toHaveAttribute("aria-pressed", "false");
  await page.unroute("**/playback-copy");
  // The new copy is held at running, so the workspace must stay open
  // while it runs, edits and all.
  const running = { json: { state: "running", progress: 0.3 } };
  await page.route("**/playback-copy", (route) => route.fulfill(running));
  await page.route("**/playback-copy/status", (route) => {
    return route.fulfill(running);
  });
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Making a playback copy")).toBeVisible();
  await expect(page.getByRole("region", { name: "Timeline" })).toBeVisible();
  await expect(skip).toHaveAttribute("aria-pressed", "false");
});

test("an H.264 upload plays with no message", async ({ page }) => {
  await openFixture(page, { name: "reverse-420.mp4" });
  await expect.poll(() => readVideoWidth(page)).toBeGreaterThan(0);
  await expect(page.getByText("This browser can’t play")).toHaveCount(0);
  const source = await page.locator("video").first().getAttribute("src");
  expect(source).not.toContain("playback-copy");
});

const holdUpload = (page: Page) => {
  return page.route("**/api/media", () => new Promise(() => undefined));
};

test("a file this browser can't play uploads as step 1 of 2", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", proResOnLinuxWebKit);
  await holdUpload(page);
  await page.goto("/");
  const chooser = page.getByLabel("Choose file");
  await chooser.setInputFiles(fixturePath("prores-hq.mov"));
  await expect(page.getByText("1/2 Uploading prores-hq.mov…"))
    .toBeVisible();
});

test("a file this browser plays uploads with no step number", async ({
  page,
}) => {
  await holdUpload(page);
  await page.goto("/");
  const chooser = page.getByLabel("Choose file");
  await chooser.setInputFiles(fixturePath("tone-silence.mp4"));
  await expect(page.getByText("Uploading tone-silence.mp4…", { exact: true }))
    .toBeVisible();
});

test("the playback copy is step 2 after a stepped upload", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", proResOnLinuxWebKit);
  await page.route("**/playback-copy**", (route) => {
    return route.fulfill({ json: { state: "running", progress: 0.42 } });
  });
  await chooseProRes(page);
  await expect(page.getByText("2/2 Making a playback copy…")).toBeVisible();
});

test("the bar stays put from the upload to the copy", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", proResOnLinuxWebKit);
  await holdUpload(page);
  await chooseProRes(page);
  const upload = page.getByRole("progressbar", { name: "Upload progress" });
  const uploadBox = await upload.boundingBox();
  const copyPage = await page.context().newPage();
  await copyPage.route("**/playback-copy**", (route) => {
    return route.fulfill({ json: { state: "running", progress: 0.42 } });
  });
  await chooseProRes(copyPage);
  const copy = copyPage.getByRole("progressbar", {
    name: "Playback copy progress",
  });
  const copyBox = await copy.boundingBox();
  expect(copyBox?.y).toBe(uploadBox?.y);
  expect(copyBox?.x).toBe(uploadBox?.x);
});
