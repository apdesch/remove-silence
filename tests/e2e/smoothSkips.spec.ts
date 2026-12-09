import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";

type Sample = Readonly<{ isSecond: boolean; time: number }>;

// The fixture's first silence is from 2 to 3.5 s. Which player is on
// screen, and its time, on every animation frame from Play past it.
const samplePlayback = (page: Page) => {
  return page.evaluate(async () => {
    const samples: Sample[] = [];
    const videos = [...document.querySelectorAll("video")];
    const isShown = (video: HTMLVideoElement) => {
      return getComputedStyle(video).opacity === "1";
    };
    for (let index = 0; index < 600; index += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const shown = videos.find(isShown);
      const time = shown?.currentTime ?? -1;
      samples.push({ isSecond: shown === videos[1], time });
      if (time > 4.2) break;
    }
    return samples;
  });
};

// A seek on a player that's playing is the stall this feature removes.
const countStalls = (page: Page) => {
  return page.evaluate(() => {
    const stalls: number[] = [];
    for (const video of document.querySelectorAll("video")) {
      video.addEventListener("seeking", () => {
        if (!video.paused) stalls.push(video.currentTime);
      });
    }
    Object.assign(window, { stalls });
  });
};

const readStalls = (page: Page) => {
  return page.evaluate(() => {
    const stalls: unknown = Reflect.get(window, "stalls");
    return stalls;
  });
};

const openVideo = async (page: Page) => {
  await openFixture(page, {
    name: "tone-silence.mp4",
    width: 1280,
    silenceCount: 2,
  });
};

test("a second player takes over at a skip, with no seek", async ({
  page,
}) => {
  await openVideo(page);
  const silence = page.getByRole("button", { name: /^Silence 1,/ });
  const name = (await silence.getAttribute("aria-label")) ?? "";
  const codes = name.match(/\d+:\d\d:\d\d:\d\d/g) ?? [];
  const [start = 0, end = 0] = codes.map((code) => {
    const [, , seconds = 0, frames = 0] = code.split(":").map(Number);
    return seconds + frames / 25;
  });
  await countStalls(page);
  await page.getByRole("button", { name: "Play" }).click();
  const samples = await samplePlayback(page);
  const landed = samples.find((sample) => sample.isSecond)?.time ?? -1;
  const before = samples.filter((sample) => !sample.isSecond).at(-1)?.time;
  expect(landed).toBeGreaterThanOrEqual(end);
  expect(landed).toBeLessThan(end + 0.1);
  expect(before ?? -1).toBeGreaterThan(start - 0.05);
  expect(before ?? -1).toBeLessThan(start + 0.25);
  expect(await readStalls(page)).toEqual([]);
});

test("pause, mute and the timecode follow the second player", async ({
  page,
}) => {
  await openVideo(page);
  const second = page.locator("video").nth(1);
  await page.keyboard.press("m");
  await page.getByRole("button", { name: "Play" }).click();
  await expect(second).toHaveAttribute("aria-hidden", "false");
  await expect(second).toHaveJSProperty("muted", true);
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  await expect(second).toHaveJSProperty("paused", true);
  await expect(page.locator("video").first())
    .toHaveJSProperty("paused", true);
  const time = await second.evaluate((element) => {
    return element instanceof HTMLVideoElement ? element.currentTime : -1;
  });
  const frames = Math.floor(time * 25 + 1e-6);
  const pad = (value: number) => String(value).padStart(2, "0");
  const code = `00:00:${pad(Math.floor(frames / 25))}:${pad(frames % 25)}`;
  await expect(page.getByLabel("Current timecode")).toHaveText(code);
});
