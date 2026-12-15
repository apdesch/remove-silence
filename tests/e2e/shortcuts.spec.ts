import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import commandKey from "./commandKey";
import makeWav from "./makeWav";
import openFixture from "./openFixture";
import waitForSeek from "./waitForSeek";

const timeline = (page: Page) => page.getByRole("region", { name: "Timeline" });

const silences = (page: Page) => {
  return timeline(page).getByRole("button", { name: /^Silence \d/ });
};

const firstStart = async (page: Page) => {
  const name = (await silences(page).first().getAttribute("aria-label")) ?? "";
  return name.match(/\d+:\d\d:\d\d[:;.]\d\d/)?.[0] ?? "missing";
};

const open = (page: Page) => {
  return openFixture(page, { width: 1280, silenceCount: 3 });
};

test("playback keys work straight after choosing a file", async ({ page }) => {
  await open(page);
  const timecode = page.getByLabel("Current timecode");
  const start = await firstStart(page);
  await page.keyboard.press("ArrowUp");
  await expect(timecode).toHaveText(start);
  await waitForSeek(page);
  await page.keyboard.press("ArrowUp");
  await expect(timecode).not.toHaveText(start);
  await waitForSeek(page);
  await page.keyboard.press("ArrowDown");
  await expect(timecode).toHaveText(start);
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.keyboard.press("k");
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
});

// Every silence's start and end, as the timeline names them.
const readEdges = async (page: Page) => {
  const names = await silences(page).evaluateAll((buttons) => {
    return buttons.map((button) => button.getAttribute("aria-label") ?? "");
  });
  return names.flatMap((name) => name.match(/\d+:\d\d:\d\d\.\d\d/g) ?? []);
};

const expectStops = async (page: Page, key: string, stops: string[]) => {
  for (const stop of stops) {
    await waitForSeek(page);
    await page.keyboard.press(key);
    await expect(page.getByLabel("Current timecode")).toHaveText(stop);
  }
};

test("Up and Down stop at every edge and split", async ({
  page,
  browserName,
}) => {
  await open(page);
  const edges = await readEdges(page);
  expect(edges).toHaveLength(6);
  // Three seconds in is inside the first silence: B splits it there.
  const seconds = ["0:00:01.00", "0:00:02.00", "0:00:03.00"];
  await expectStops(page, "Shift+ArrowRight", seconds);
  await waitForSeek(page);
  await page.keyboard.press("b");
  await expect(silences(page)).toHaveCount(4);
  await page.keyboard.press("Home");
  // The last silence runs to the end of the file: the playhead stops on its
  // edge, the very end, as a drag there does. WebKit on Linux never finishes
  // a seek to the very end, so that stop is checked in Chromium only.
  const all = [...edges, "0:00:03.00"].toSorted();
  const stops = browserName === "webkit" ? all.slice(0, -1) : all;
  await expectStops(page, "ArrowUp", stops);
  await expectStops(page, "ArrowDown", stops.slice(0, -1).toReversed());
  await expectStops(page, "ArrowDown", ["0:00:00.00"]);
});

test("at the end, on the last silence, nothing to split or add", async ({
  page,
}) => {
  await open(page);
  await waitForSeek(page);
  await page.keyboard.press("End");
  await waitForSeek(page);
  await page.keyboard.press("ArrowUp");
  const split = page.getByRole("button", { name: /^Split region/ });
  await expect(split).toHaveAccessibleName(/nothing to split here/);
  await expect(split).toBeDisabled();
  await expect(page.getByRole("button", { name: /^Add silent region/ }))
    .toHaveCount(0);
});

test("edit and view keys: skip, zoom, add, undo", async ({ page }) => {
  await open(page);
  const skip = page.getByRole("button", { name: "Skip silences" });
  await page.keyboard.press("s");
  await expect(skip).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Equal");
  await expect(page.getByRole("button", { name: "Zoom out" })).toBeEnabled();
  await page.keyboard.press("Shift+Z");
  await expect(page.getByRole("button", { name: "Zoom out" })).toBeDisabled();
  // The playhead is at the start, on sound: B adds a silence there.
  await page.keyboard.press("b");
  await expect(silences(page)).toHaveCount(4);
  await page.keyboard.press(`${commandKey()}+z`);
  await expect(silences(page)).toHaveCount(3);
});

test("region keys act on the selection; Alt nudges by ten", async ({
  page,
}) => {
  await open(page);
  const first = silences(page).first();
  await first.click();
  const before = await firstStart(page);
  await page.keyboard.press("Alt+BracketRight");
  await expect.poll(() => firstStart(page)).not.toBe(before);
  await page.keyboard.press("Delete");
  await expect(silences(page)).toHaveCount(2);
});

test("keys typed into a field stay in the field", async ({ page }) => {
  await open(page);
  const threshold = page.getByLabel("Threshold").first();
  await threshold.click();
  await page.keyboard.press("s");
  const skip = page.getByRole("button", { name: "Skip silences" });
  await expect(skip).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByLabel("Current timecode")).toHaveText("0:00:00.00");
});

test("Ctrl+O (⌘O on Apple) opens the file picker", async ({ page }) => {
  // Playwright needs a moment to start listening, so it starts first.
  const chooser = page.waitForEvent("filechooser");
  await open(page);
  await page.keyboard.press(`${commandKey()}+o`);
  await chooser;
});

test("Space plays and pauses even when a button has focus", async ({
  page,
}) => {
  await open(page);
  const skip = page.getByRole("button", { name: "Skip silences" });
  await skip.click();
  await expect(skip).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(skip).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Export", exact: true }).focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await skip.focus();
  await page.keyboard.press("Enter");
  await expect(skip).toHaveAttribute("aria-pressed", "true");
});

const bindKeys = (page: Page, overrides: Record<string, string[]>) => {
  return page.addInitScript((text) => {
    localStorage.setItem("keyboardShortcuts.v1", text);
  }, JSON.stringify(overrides));
};

test("with Play/pause moved off Space, Space presses buttons", async ({
  page,
}) => {
  await bindKeys(page, { playPause: ["P"] });
  await open(page);
  const skip = page.getByRole("button", { name: "Skip silences" });
  await skip.focus();
  await page.keyboard.press("Space");
  await expect(skip).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  await page.keyboard.press("p");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
});

test("any action bound to Space beats the focused button", async ({
  page,
}) => {
  await bindKeys(page, { playPause: ["P"], openExport: ["Space"] });
  await open(page);
  const skip = page.getByRole("button", { name: "Skip silences" });
  await skip.click();
  await page.keyboard.press("Space");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(skip).toHaveAttribute("aria-pressed", "false");
});

test("Space bound to an action that can't run still skips the button", async ({
  page,
}) => {
  await bindKeys(page, { playPause: ["P"], openExport: ["Space"] });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const file = makeWav({ name: "quiet.wav", seconds: 3, isSilent: true });
  await page.getByLabel("Choose file").setInputFiles(file);
  // Export is also disabled for a moment before the file opens.
  const nothingLeft = page.getByTitle("Nothing would be left to export");
  await expect(nothingLeft).toBeVisible();
  const skip = page.getByRole("button", { name: "Skip silences" });
  await skip.click();
  await expect(skip).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Space");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(skip).toHaveAttribute("aria-pressed", "false");
});

test("Tab bound to an action runs it instead of moving focus", async ({
  page,
}) => {
  await bindKeys(page, { playPause: ["Tab"] });
  await open(page);
  const skip = page.getByRole("button", { name: "Skip silences" });
  await skip.focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(skip).toBeFocused();
  const threshold = page.getByLabel("Threshold").first();
  await threshold.focus();
  await page.keyboard.press("Tab");
  await expect(threshold).not.toBeFocused();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
});

test("Enter bound to an action beats the focused button", async ({
  page,
}) => {
  await bindKeys(page, { playPause: ["Space", "Enter"] });
  await open(page);
  const skip = page.getByRole("button", { name: "Skip silences" });
  await skip.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(skip).toHaveAttribute("aria-pressed", "true");
});
