import { expect, test } from "@playwright/test";
import openFixture from "./openFixture";

test("? opens the shortcut editor, and search filters it", async ({
  page,
}) => {
  await page.goto("/");
  const editor = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  // Pressed again until the page has hydrated and listens for keys.
  await expect(async () => {
    await page.keyboard.press("Shift+Slash");
    await expect(editor).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(editor.getByText("Toggle keep / remove")).toBeVisible();
  await editor.getByLabel("Search shortcuts").fill("zoom");
  await expect(editor.getByText("Zoom to fit")).toBeVisible();
  await expect(editor.getByText("Toggle keep / remove")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(editor).toBeHidden();
});

test("the Settings menu opens it, and keys don't act behind it", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("menuitem", { name: "Keyboard shortcuts…" }).click();
  const editor = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  await expect(editor).toBeVisible();
  await page.keyboard.press("l");
  await page.waitForTimeout(300);
  // The page behind a modal dialog is hidden from role queries, so the
  // video element itself says whether L started playback.
  const isPaused = await page.evaluate(() => {
    return document.querySelector("video")?.paused ?? false;
  });
  expect(isPaused).toBe(true);
  await editor.getByRole("button", { name: "Done" }).click();
  await expect(editor).toBeHidden();
});
