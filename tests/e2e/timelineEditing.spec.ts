import { expect,  test } from "@playwright/test";

import type { Locator, Page } from "@playwright/test";

import commandKey from "./commandKey";
import openFixture from "./openFixture";


const silences = (page: Page) => {
  return page.getByRole("button", { name: /^Silence \d/ });
};

// An audio-only file's clock counts hundredths: 0:00:03.47 is frame 347.
const framesIn = async (region: Locator) => {
  const name = (await region.getAttribute("aria-label")) ?? "";
  const codes = [...name.matchAll(/(\d+):(\d\d):(\d\d)\.(\d\d)/g)];
  return codes.map(([, hours, minutes, seconds, frames]) => {
    const totalSeconds = Number(hours) * 3600 + Number(minutes) * 60;
    return (totalSeconds + Number(seconds)) * 100 + Number(frames);
  });
};

const header = (page: Page) => page.getByRole("banner");

test("trimming with the keyboard is one undoable step", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const first = silences(page).first();
  const [, endBefore = 0] = await framesIn(first);
  await first.click();
  const handleName = "Trim the end of silence 1";
  const handle = page.getByRole("slider", { name: handleName });
  await handle.press("ArrowLeft");
  const endOf = async () => (await framesIn(first))[1];
  await expect.poll(endOf).toBe(endBefore - 1);
  await header(page).getByRole("button", { name: "Undo" }).click();
  await expect.poll(endOf).toBe(endBefore);
});

// Drags a handle to the timeline's far end, past anything in its way.
const dragToEnd = async (page: Page, handle: Locator) => {
  const box = await handle.boundingBox();
  const timeline = page.getByRole("region", { name: "Timeline" });
  const track = await timeline.boundingBox();
  if (!box || !track) throw new Error("timeline is not visible");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width - 5, box.y + box.height / 2);
  await page.mouse.up();
};

test("a dragged edge stops at the next silence and joins it", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const [first, second] = [silences(page).nth(0), silences(page).nth(1)];
  const [, secondEnd = 0] = await framesIn(second);
  await first.click();
  const handleName = "Trim the end of silence 1";
  await dragToEnd(page, page.getByRole("slider", { name: handleName }));
  await expect(silences(page)).toHaveCount(2);
  const endOf = async () => (await framesIn(first))[1];
  await expect.poll(endOf).toBe(secondEnd);
});

test("a sound's handle moves the silence beside it", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const first = silences(page).first();
  const [, endBefore = 0] = await framesIn(first);
  await page.getByRole("button", { name: /^Sound 2,/ }).click();
  const handleName = "Trim the start of sound 2";
  const handle = page.getByRole("slider", { name: handleName });
  await handle.press("ArrowRight");
  const endOf = async () => (await framesIn(first))[1];
  await expect.poll(endOf).toBe(endBefore + 1);
  await header(page).getByRole("button", { name: "Undo" }).click();
  await expect.poll(endOf).toBe(endBefore);
});

test("a sound dragged across a silence joins the next sound", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.getByRole("button", { name: /^Sound 2,/ }).click();
  const handleName = "Trim the end of sound 2";
  await dragToEnd(page, page.getByRole("slider", { name: handleName }));
  await expect(silences(page)).toHaveCount(2);
  const selected = page.locator("[aria-pressed='true'][data-overlay-key]");
  await expect(selected).toHaveAttribute("aria-label", /^Sound 2,/);
});

type TouchType = "touchStart" | "touchMove" | "touchEnd";

// Presses on Sound 2 at one fraction of its width and drags to another.
const drawOnSound = async (page: Page, from: number, to: number) => {
  const sound = await page.getByRole("button", { name: /^Sound 2,/ })
    .boundingBox();
  if (!sound) throw new Error("sound 2 is not visible");
  const y = sound.y + sound.height / 2;
  await page.mouse.move(sound.x + sound.width * from, y);
  await page.mouse.down();
  await page.mouse.move(sound.x + sound.width * to, y, { steps: 10 });
  return sound;
};

test("dragging on a sound draws a silence, undone in one step", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await drawOnSound(page, 0.3, 0.7);
  await page.mouse.up();
  await expect(silences(page)).toHaveCount(4);
  const selected = page.locator("[aria-pressed='true'][data-overlay-key]");
  await expect(selected).toHaveAttribute("aria-label", /^Silence 2,/);
  await page.keyboard.press(`${commandKey()}+z`);
  await expect(silences(page)).toHaveCount(3);
});

test("Esc cancels a drawing drag", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await drawOnSound(page, 0.3, 0.7);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(silences(page)).toHaveCount(3);
  const selected = page.locator("[aria-pressed='true'][data-overlay-key]");
  await expect(selected).toHaveCount(0);
});

test.describe("on touch", () => {
  test.use({ hasTouch: true });

  test("holding then dragging draws; a plain drag doesn't", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "touch is sent through Chromium");
    await openFixture(page, { width: 1280, silenceCount: 3 });
    const box = await page.getByRole("button", { name: /^Sound 2,/ })
      .boundingBox();
    if (!box) throw new Error("sound 2 is not visible");
    const session = await page.context().newCDPSession(page);
    const y = box.y + box.height / 2;
    const touch = async (type: TouchType, x = 0) => {
      const touchPoints = type === "touchEnd" ? [] : [{ x, y }];
      await session.send("Input.dispatchTouchEvent", { type, touchPoints });
    };
    const xs = [0.3, 0.4, 0.5, 0.6, 0.7].map((at) => box.x + box.width * at);
    const swipe = async (holdMilliseconds: number) => {
      await touch("touchStart", xs[0]);
      await page.waitForTimeout(holdMilliseconds);
      for (const x of xs.slice(1)) await touch("touchMove", x);
      await touch("touchEnd");
    };
    await swipe(0);
    await page.waitForTimeout(300);
    await expect(silences(page)).toHaveCount(3);
    await swipe(1000);
    await expect(silences(page)).toHaveCount(4);
  });
});

test("a sound narrowed to nothing joins its silences", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.getByRole("button", { name: /^Sound 2,/ }).click();
  const handleName = "Trim the start of sound 2";
  await dragToEnd(page, page.getByRole("slider", { name: handleName }));
  await expect(silences(page)).toHaveCount(2);
  const selected = page.locator("[aria-pressed='true'][data-overlay-key]");
  await expect(selected).toHaveAttribute("aria-label", /^Silence 1,/);
});

test("delete marker, undo and redo", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const deleteButton = page.getByRole("button", {
    name: "Delete",
    exact: true,
  });
  await expect(deleteButton).toBeDisabled();
  await silences(page).first().click();
  await expect(page.getByText("Silence 1", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Delete marker" }).click();
  await expect(silences(page)).toHaveCount(2);
  await header(page).getByRole("button", { name: "Undo" }).click();
  await expect(silences(page)).toHaveCount(3);
  await header(page).getByRole("button", { name: "Redo" }).click();
  await expect(silences(page)).toHaveCount(2);
});

test("marking a sound silent joins it to the silences beside it", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.getByRole("button", { name: /^Sound 2,/ }).click();
  await page.getByRole("button", { name: "Mark as silent" }).click();
  // Sound 2 sits between silences 1 and 2: the three become one.
  await expect(silences(page)).toHaveCount(2);
  await header(page).getByRole("button", { name: "Undo" }).click();
  await expect(silences(page)).toHaveCount(3);
});

test("undo restores old settings without re-detecting", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const minimum = page.getByLabel("Minimum to strip").first();
  await minimum.fill("60");
  await minimum.press("Enter");
  await expect(silences(page)).toHaveCount(2);
  await silences(page).first().click();
  await page.getByRole("button", { name: "Delete marker" }).click();
  await expect(silences(page)).toHaveCount(1);
  const undo = header(page).getByRole("button", { name: "Undo" });
  await undo.click();
  await expect(silences(page)).toHaveCount(2);
  await undo.click();
  await expect(minimum).toHaveValue("12");
  await expect(silences(page)).toHaveCount(3);
});

test("undo takes back a slider drag straight away", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const number = page.getByLabel("Threshold").first();
  const slider = page.getByRole("slider", { name: "Threshold" });
  const before = await number.inputValue();
  const box = await slider.boundingBox();
  if (!box) throw new Error("The Threshold slider has no box");
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.5, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.8, y, { steps: 8 });
  await page.mouse.up();
  await expect(slider).toBeFocused();
  await expect(number).not.toHaveValue(before);
  await page.keyboard.press(`${commandKey()}+z`);
  await expect(number).toHaveValue(before);
  await slider.press("ArrowRight");
  await expect(number).not.toHaveValue(before);
  await page.keyboard.press(`${commandKey()}+z`);
  await expect(number).toHaveValue(before);
});

test("closing a file with edits asks first", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await silences(page).first().click();
  await page.getByRole("button", { name: "Delete marker" }).click();
  await header(page).getByRole("button", { name: "Close file" }).click();
  const dialog = page.getByRole("dialog", { name: "Close tone-silence.wav?" });
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(header(page).getByText("tone-silence.wav")).toBeVisible();
  await header(page).getByRole("button", { name: "Close file" }).click();
  await page.getByRole("button", { name: "Close file" }).last().click();
  await expect(header(page).getByText("tone-silence.wav")).toHaveCount(0);
});
