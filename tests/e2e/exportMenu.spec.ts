import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";

// The dropdown is for larger screens; a phone gets the Export sheet
// (exportSheet.spec.ts).
test.skip(({ isMobile }) => isMobile);

// Before any export there's one Export button; after one, the split
// button's arrow opens the menu instead.
const openExportMenu = async (page: Page) => {
  const more = page.getByRole("button", { name: "More export options" });
  if (await more.isVisible()) return more.click();
  await page.getByRole("button", { name: "Export", exact: true }).click();
};

test("a video file offers video and audio exports", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4" });
  await openExportMenu(page);
  const menu = page.getByRole("menu");
  await expect(menu.getByText("Export video")).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: /^QuickTime/ }))
    .toBeVisible();
  await expect(menu.getByRole("menuitem", { name: /^MP3/ })).toBeVisible();
});

test("an audio file offers audio exports only", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  await openExportMenu(page);
  const menu = page.getByRole("menu");
  await expect(menu.getByText("Export audio")).toBeVisible();
  await expect(menu.getByText("Export video")).toHaveCount(0);
});

test("choosing a format downloads the cut file", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  await openExportMenu(page);
  const downloading = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /^WAV/ }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("tone-silence-cut.wav");
  await expect(page.getByRole("button", { name: /^Export/ }).first())
    .toBeVisible();
});

test("Avid Media Composer saves a CMX3600 EDL", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  await openExportMenu(page);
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
  await openExportMenu(page);
  const downloading = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Adobe Premiere Pro" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("tone-silence-cut.xml");
  const xml = readFileSync(await download.path(), "utf8");
  expect(xml).toContain("<xmeml version=\"4\">");
});

test("DaVinci Resolve saves OpenTimelineIO", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  await openExportMenu(page);
  const downloading = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "DaVinci Resolve" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("tone-silence-cut.otio");
  const otio = JSON.parse(readFileSync(await download.path(), "utf8"));
  expect(otio.OTIO_SCHEMA).toBe("Timeline.1");
});

test("Final Cut Pro saves FCPXML at its newer version", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  await openExportMenu(page);
  const downloading = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Final Cut Pro" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("tone-silence-cut.fcpxml");
  const xml = readFileSync(await download.path(), "utf8");
  expect(xml).toContain("<fcpxml version=\"1.11\">");
});

test("OpenTimelineIO saves an .otio timeline", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  await openExportMenu(page);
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
  await openExportMenu(page);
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
  await openExportMenu(page);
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
    await openExportMenu(page);
    const sent = page.waitForRequest(/\/exports$/);
    await page.getByRole("menuitem", { name: /^WAV/ }).click();
    return (await sent).postDataJSON();
  };
  const ripple = await exportWav();
  expect(ripple.mode).toBe("ripple");
  expect(ripple.kept.length).toBeGreaterThan(1);
  await expect(page.getByRole("button", { name: /^Export/ }).first())
    .toBeVisible();
  await page.getByRole("button", { name: "Leave gaps" }).click();
  const gaps = await exportWav();
  expect(gaps.mode).toBe("gaps");
  expect(gaps.kept).toEqual(ripple.kept);
});

test("after an export the split button repeats it", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await openExportMenu(page);
  const first = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "DaVinci Resolve" }).click();
  await first;
  const again = page.getByRole("button", { name: "Export to Resolve" });
  await expect(again).toBeVisible();
  const second = page.waitForEvent("download");
  await again.click();
  expect((await second).suggestedFilename()).toBe("tone-silence-cut.otio");
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await expect(page.getByRole("button", { name: "Export to Resolve" }))
    .toBeVisible();
});

// The header squeezed it once and the label wrapped onto two lines.
test("the split button's label stays on one line", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("lastExport.v1", "source");
  });
  await openFixture(page, { name: "tone-silence.mp4", width: 640 });
  const run = page.getByRole("button", { name: "Export same format" });
  // The label's line boxes: one per line it takes.
  const lines = await run.evaluate((button) => {
    const text = [...button.childNodes].find((node) => {
      return node.nodeType === Node.TEXT_NODE && node.textContent?.trim();
    });
    if (!text) return 0;
    const range = document.createRange();
    range.selectNodeContents(text);
    return range.getClientRects().length;
  });
  expect(lines).toBe(1);
});

test("Ctrl+E opens the export menu", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.keyboard.press("Control+e");
  await expect(page.getByRole("menuitem", { name: /^WAV/ })).toBeVisible();
});

test("closing the file stops its export", async ({ page }) => {
  const exportId = "00000000-0000-4000-8000-000000000000";
  await page.route("**/exports", (route) => {
    return route.fulfill({ status: 202, json: { exportId } });
  });
  // The progress stream never answers, like a long export still running.
  await page.route("**/progress", () => new Promise(() => undefined));
  await openFixture(page, { silenceCount: 3 });
  await openExportMenu(page);
  const progress = page.waitForRequest("**/progress");
  await page.getByRole("menuitem", { name: /^WAV/ }).click();
  const request = await progress;
  const dropped = page.waitForEvent("requestfailed", (failed) => {
    return failed === request;
  });
  await page.getByRole("button", { name: "Close file" }).click();
  await dropped;
});
