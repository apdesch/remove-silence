import { expect, test } from "@playwright/test";

import fixturePath from "../../scripts/fixturePath";
import fetchPcm from "./fetchPcm";
import openFixture from "./openFixture";
import uploadFixture from "./uploadFixture";

const reason = "This video’s sound and picture start at different times.";

test("sound that starts late is analyzed where it plays", async ({
  request,
}) => {
  const { id } = await uploadFixture(request, "late-sound.mp4");
  const samples = await fetchPcm(request, id);
  const firstLoud = samples.findIndex((sample) => Math.abs(sample) > 0.1);
  // Half a second at 16 kHz, less the few ms of the AAC encoder's padding.
  expect(Math.abs(firstLoud - 8000)).toBeLessThan(80);
});

test("the loading bar says why it needs a copy", async ({ page }) => {
  await page.route("**/playback-copy**", (route) => {
    return route.fulfill({ json: { state: "running", progress: 0.42 } });
  });
  await page.goto("/");
  await page.getByLabel("Choose file").setInputFiles(
    fixturePath("late-sound.mp4"),
  );
  await expect(page.getByText("Making a playback copy…")).toBeVisible();
  await expect(page.getByText(reason)).toBeVisible();
});

test("it plays from the copy, in step in every browser", async ({ page }) => {
  await openFixture(page, { name: "late-sound.mp4" });
  const source = await page.locator("video").first().evaluate((element) => {
    return element instanceof HTMLVideoElement ? element.currentSrc : "";
  });
  expect(source).toContain("/playback-copy");
});
