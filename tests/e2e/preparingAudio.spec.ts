import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import fixturePath from "../../scripts/fixturePath";

const choose = async (page: Page, name: string) => {
  await page.goto("/");
  await page.getByLabel("Choose file").setInputFiles(fixturePath(name));
};

const answerScrub = (page: Page, json: object) => {
  return page.route(/\/scrub(\/status)?$/, (route) => {
    return route.fulfill({ json });
  });
};

const header = (page: Page) => page.getByRole("banner");

test("preparing the audio is the last step, at half the bar or more", async ({
  page,
}) => {
  await answerScrub(page, { state: "running", progress: 0.5 });
  await choose(page, "tone-silence.mp4");
  await expect(page.getByText("2/2 Preparing audio…")).toBeVisible();
  const bar = page.getByRole("progressbar", {
    name: "Preparing audio progress",
  });
  await expect(bar).toHaveAttribute("aria-valuenow", "75");
  await expect(header(page).getByText("tone-silence.mp4")).toHaveCount(0);
});

test("Cancel while preparing the audio returns to the drop zone", async ({
  page,
}) => {
  await answerScrub(page, { state: "running", progress: 0.5 });
  await choose(page, "tone-silence.mp4");
  await expect(page.getByText("2/2 Preparing audio…")).toBeVisible();
  const deleting = page.waitForRequest((request) => {
    return request.method() === "DELETE";
  });
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("Drop an audio or video file")).toBeVisible();
  await deleting;
});

test("a file whose audio can't be prepared still opens", async ({ page }) => {
  await answerScrub(page, { state: "failed", progress: 0 });
  await choose(page, "tone-silence.mp4");
  await expect(header(page).getByText("tone-silence.mp4")).toBeVisible();
});
