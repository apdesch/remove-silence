import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import openFixture from "./openFixture";

test("a video file offers video and audio exports", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4" });
  await page.getByRole("button", { name: "Export" }).click();
  const menu = page.getByRole("menu");
  await expect(menu.getByText("Export video")).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: /^QuickTime/ }))
    .toBeVisible();
  await expect(menu.getByRole("menuitem", { name: /^MP3/ })).toBeVisible();
});

test("an audio file offers audio exports only", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  await page.getByRole("button", { name: "Export" }).click();
  const menu = page.getByRole("menu");
  await expect(menu.getByText("Export audio")).toBeVisible();
  await expect(menu.getByText("Export video")).toHaveCount(0);
});

test("choosing a format downloads the cut file", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  await page.getByRole("button", { name: "Export" }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /^WAV/ }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("tone-silence-cut.wav");
  await expect(page.getByRole("button", { name: "Export" })).toBeVisible();
});

test("Avid Media Composer saves a CMX3600 EDL", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  await page.getByRole("button", { name: "Export" }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Avid Media Composer" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("tone-silence-cut.edl");
  const path = await download.path();
  const edl = readFileSync(path, "utf8");
  // An audio file goes on a 29.97 timeline by default.
  expect(edl).toMatch(/^TITLE: tone-silence-cut\nFCM: NON-DROP FRAME\n/);
  expect(edl).toContain("* FROM CLIP NAME: tone-silence.wav");
});

test("Adobe Premiere Pro saves FCP7 XML", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  await page.getByRole("button", { name: "Export" }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Adobe Premiere Pro" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("tone-silence-cut.xml");
  const xml = readFileSync(await download.path(), "utf8");
  expect(xml).toContain("<xmeml version=\"4\">");
});

test("DaVinci Resolve saves FCPXML", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  await page.getByRole("button", { name: "Export" }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "DaVinci Resolve" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("tone-silence-cut.fcpxml");
  const xml = readFileSync(await download.path(), "utf8");
  expect(xml).toContain("<fcpxml version=\"1.9\">");
});

test("Final Cut Pro saves FCPXML at its newer version", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  await page.getByRole("button", { name: "Export" }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Final Cut Pro" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("tone-silence-cut.fcpxml");
  const xml = readFileSync(await download.path(), "utf8");
  expect(xml).toContain("<fcpxml version=\"1.11\">");
});

test("OpenTimelineIO saves an .otio timeline", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  await page.getByRole("button", { name: "Export" }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "OpenTimelineIO" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("tone-silence-cut.otio");
  const otio = JSON.parse(readFileSync(await download.path(), "utf8"));
  expect(otio.OTIO_SCHEMA).toBe("Timeline.1");
});

test("an audio file's editor timeline uses the chosen frame rate", async ({
  page,
}) => {
  await openFixture(page, { silenceCount: 3 });
  await page.getByRole("button", { name: "Export" }).click();
  // By keyboard, as a submenu should work: → opens it, Enter chooses.
  const frameRate = page.getByRole("menuitem", { name: /^Frame rate/ });
  await frameRate.focus();
  await page.keyboard.press("ArrowRight");
  const pal = page.getByRole("menuitemradio", { name: "25", exact: true });
  const first = page.getByRole("menuitemradio", { name: "23.976" });
  await expect(first).toBeFocused();
  await pal.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowLeft");
  await expect(frameRate).toContainText("25");
  const downloading = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Avid Media Composer" }).click();
  const edl = readFileSync(await (await downloading).path(), "utf8");
  expect(edl).toContain("FCM: NON-DROP FRAME");
});

test("a video file keeps its own rate, with no choice", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4" });
  await page.getByRole("button", { name: "Export" }).click();
  await expect(page.getByRole("menuitem", { name: "Avid Media Composer" }))
    .toBeVisible();
  await expect(page.getByRole("menuitem", { name: /^Frame rate/ }))
    .toHaveCount(0);
});

// Playback skips the silences, so an export made without pressing Cut must
// remove them too, or the file would come back unchanged.
test("an export without Cut still removes the silences", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  const exportWav = async () => {
    await page.getByRole("button", { name: "Export" }).click();
    const sent = page.waitForRequest(/\/exports$/);
    await page.getByRole("menuitem", { name: /^WAV/ }).click();
    return (await sent).postDataJSON();
  };
  const ripple = await exportWav();
  expect(ripple.mode).toBe("ripple");
  expect(ripple.kept.length).toBeGreaterThan(1);
  await expect(page.getByRole("button", { name: "Export" })).toBeVisible();
  await page.getByRole("button", { name: "Leave gaps" }).click();
  const gaps = await exportWav();
  expect(gaps.mode).toBe("gaps");
  expect(gaps.kept).toEqual(ripple.kept);
});
