import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import fixturePath from "../../scripts/fixturePath";

const header = (page: Page) => page.getByRole("banner");

const openFirstFile = async (page: Page) => {
  await page.goto("/");
  const chooser = page.getByLabel("Choose file");
  await chooser.setInputFiles(fixturePath("tone-silence.wav"));
  await expect(header(page).getByText("tone-silence.wav")).toBeVisible();
  const source = await page.locator("video").getAttribute("src");
  return source?.split("/")[3] ?? "";
};

test("opening another file replaces the current one", async ({ page }) => {
  // Playwright needs a moment to start listening, so it starts first.
  const chooser = page.waitForEvent("filechooser");
  const firstId = await openFirstFile(page);
  await header(page).getByRole("button", { name: "Open another file" }).click();
  await (await chooser).setFiles(fixturePath("tone-silence.mp3"));
  await expect(header(page).getByText("tone-silence.mp3")).toBeVisible();
  await expect.poll(async () => {
    return (await page.request.get(`/api/media/${firstId}`)).status();
  }).toBe(404);
});

test("closing the file returns to the drop zone", async ({ page }) => {
  const firstId = await openFirstFile(page);
  await header(page).getByRole("button", { name: "Close file" }).click();
  await expect(header(page).getByRole("button", { name: "Close file" }))
    .toHaveCount(0);
  await expect(page.getByText("Drop an audio or video file")).toBeVisible();
  await expect.poll(async () => {
    return (await page.request.get(`/api/media/${firstId}`)).status();
  }).toBe(404);
});
