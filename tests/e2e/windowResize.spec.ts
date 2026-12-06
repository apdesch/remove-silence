import { expect, test } from "@playwright/test";

import type { Locator, Page } from "@playwright/test";

import openFixture from "./openFixture";

type Row = Readonly<{ top: number; height: number }>;

const rowOf = async (locator: Locator): Promise<Row> => {
  const box = await locator.boundingBox();
  const top = Math.round(box?.y ?? -1);
  return { top, height: Math.round(box?.height ?? -1) };
};

const centerOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  return Math.round((box?.y ?? 0) + (box?.height ?? 0) / 2);
};

const button = (page: Page, name: string) => {
  return page.getByRole("button", { name, exact: true });
};

// Phones have their own layout; from tablet width up nothing may wrap.
const widths = Array.from({ length: 21 }, (_, step) => 1280 - step * 32);

test.skip(
  () => test.info().project.use.isMobile === true,
  "resizes a desktop window",
);

test("the transport and timeline toolbar stay one row", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.getByRole("button", { name: /^Silence 1,/ }).click();
  const play = button(page, "Play");
  const timecode = page.getByLabel("Current timecode");
  const remove = button(page, "Delete marker");
  const fit = button(page, "Zoom to fit");
  const heading = page.getByRole("heading", { name: "Timeline" });
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    expect(await centerOf(timecode), `timecode at ${width}`)
      .toBe(await centerOf(play));
    expect(await centerOf(fit), `tools at ${width}`)
      .toBe(await centerOf(remove));
    expect(await centerOf(heading), `heading at ${width}`)
      .toBe(await centerOf(remove));
  }
});

test("selecting and clearing never move the timeline", async ({ page }) => {
  await openFixture(page, { width: 900, silenceCount: 3 });
  const ruler = page.locator("[data-timeline-scroller]");
  const fit = button(page, "Zoom to fit");
  const before = [await rowOf(ruler), await rowOf(fit)];
  await page.getByRole("button", { name: /^Silence 1,/ }).click();
  expect([await rowOf(ruler), await rowOf(fit)]).toEqual(before);
  await page.keyboard.press("Escape");
  expect([await rowOf(ruler), await rowOf(fit)]).toEqual(before);
});

test("stepping through silences never changes the stepper's width", async ({
  page,
}) => {
  await openFixture(page, { width: 900, silenceCount: 3 });
  const stepper = page.getByRole("group", { name: "Silences" });
  const width = (await stepper.boundingBox())?.width;
  // The first press lands on silence 1, ahead of the playhead.
  await button(page, "Next silence").click();
  await button(page, "Next silence").click();
  await expect(stepper.getByText("2/3", { exact: true })).toBeVisible();
  expect((await stepper.boundingBox())?.width).toBe(width);
});
