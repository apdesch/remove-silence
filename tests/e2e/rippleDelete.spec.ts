import { expect, test, type Page } from "@playwright/test";
import fixturePath from "../../scripts/fixturePath";

const openFixture = async (page: Page) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const chooser = page.getByLabel("Choose file");
  await chooser.setInputFiles(fixturePath("tone-silence.wav"));
  await expect(silences(page)).toHaveCount(3);
};

const timeline = (page: Page) => page.getByRole("region", { name: "Timeline" });

const silences = (page: Page) => {
  return timeline(page).getByRole("button", { name: /^Silence \d/ });
};

const clips = (page: Page) => {
  return timeline(page).getByRole("button", { name: /^Clip \d/ });
};

const totalTimecode = (page: Page) => {
  return page.getByLabel("Current timecode").locator("xpath=../span");
};

// Audio-only timecode counts hundredths: 00:00:03:47 is 3.47 s.
const secondsIn = (timecode: string) => {
  const [hours, minutes, seconds, frames] = timecode.split(":").map(Number);
  const whole = (hours ?? 0) * 3600 + (minutes ?? 0) * 60 + (seconds ?? 0);
  return whole + (frames ?? 0) / 100;
};

// The fixture ends in a silence, so three silences leave three clips.
const rippleDelete = async (page: Page) => {
  await page.getByRole("button", { name: "Ripple delete" }).click();
  await expect(clips(page)).toHaveCount(3);
};

test("ripple delete shortens the sequence and undo restores", async ({
  page,
}) => {
  await openFixture(page);
  const before = (await totalTimecode(page).textContent()) ?? "";
  await expect(page.getByText(/^Removes \d+:\d\d of/)).toBeVisible();
  await rippleDelete(page);
  await expect(silences(page)).toHaveCount(0);
  await expect(totalTimecode(page)).not.toHaveText(before);
  await page.getByRole("checkbox", { name: "Leave gaps" }).check();
  await expect(totalTimecode(page)).toHaveText(before);
  await page.getByRole("banner").getByRole("button", { name: "Undo" }).click();
  await expect(silences(page)).toHaveCount(3);
});

test("clips can be deleted after a cut, but not the last", async ({ page }) => {
  await openFixture(page);
  await rippleDelete(page);
  const deleteClip = page.getByRole("button", { name: "Delete clip" });
  await clips(page).nth(1).click();
  await deleteClip.click();
  await expect(clips(page)).toHaveCount(2);
  await clips(page).nth(1).click();
  await deleteClip.click();
  await clips(page).first().click();
  await expect(deleteClip).toBeDisabled();
  await expect(page.getByText("A cut keeps at least one clip.")).toBeVisible();
});

test("playback jumps over removed silence", async ({ page }) => {
  await openFixture(page);
  const name = (await silences(page).first().getAttribute("aria-label")) ?? "";
  const [start = "", end = ""] = name.match(/\d\d:\d\d:\d\d:\d\d/g) ?? [];
  await rippleDelete(page);
  await page.getByRole("button", { name: "Play" }).click();
  const samples = await page.evaluate(async () => {
    const media = document.querySelector("audio, video");
    const times: number[] = [];
    if (!(media instanceof HTMLMediaElement)) return times;
    for (let index = 0; index < 60; index += 1) {
      times.push(media.currentTime);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    return times;
  });
  const [silenceStart, silenceEnd] = [secondsIn(start), secondsIn(end)];
  const inside = samples.filter((time) => {
    return time > silenceStart + 0.1 && time < silenceEnd - 0.1;
  });
  expect(samples.at(-1) ?? 0).toBeGreaterThan(silenceEnd);
  expect(inside).toEqual([]);
});

test("play at the end of a cut starts again from the first clip", async ({
  page,
}) => {
  await openFixture(page);
  await rippleDelete(page);
  const canvas = await timeline(page).locator("canvas").boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width - 20, canvas.y + 10);
  const play = page.getByRole("button", { name: "Play" });
  await play.click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(play).toBeVisible();
  await play.click();
  const readTime = () => {
    return page.evaluate(() => {
      const media = document.querySelector("audio, video");
      return media instanceof HTMLMediaElement ? media.currentTime : -1;
    });
  };
  await expect.poll(readTime).toBeLessThan(1);
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect.poll(readTime).toBeGreaterThan(0.6);
});

test("a file that is all silence can't be ripple deleted", async ({ page }) => {
  await openFixture(page);
  const threshold = page.getByLabel("Threshold").first();
  await threshold.fill("0");
  await threshold.press("Enter");
  const nothingLeft = "Removes everything: nothing would be left";
  await expect(page.getByText(nothingLeft)).toBeVisible();
  const ripple = page.getByRole("button", { name: /^Ripple delete/ });
  await expect(ripple).toBeDisabled();
  await expect(ripple).toHaveAccessibleName(
    "Ripple delete (nothing would be left)",
  );
});
