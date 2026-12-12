import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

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
  await expect(editor.getByText("Split or add silent region")).toBeVisible();
  await editor.getByLabel("Search shortcuts").fill("zoom");
  await expect(editor.getByText("Zoom to fit")).toBeVisible();
  await expect(editor.getByText("Split or add silent region")).toHaveCount(0);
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
  // A deliberate window: L must not start playback behind the dialog.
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

// A menu item on larger screens, a row in the Settings sheet on a phone.
const openEditor = async (page: Page) => {
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const name = "Keyboard shortcuts…";
  const menuItem = page.getByRole("menuitem", { name });
  await menuItem.or(page.getByRole("button", { name })).click();
  return page.getByRole("dialog", { name: "Keyboard shortcuts" });
};

test.describe("recording new keys", () => {
  // Touch-only devices get a read-only list (no hardware keyboard).
  test.skip(({ isMobile }) => isMobile);

  test("a free key saves, lasts a reload and works", async ({ page }) => {
    await openFixture(page, { width: 1280, silenceCount: 3 });
    let editor = await openEditor(page);
    await editor.getByRole("button", { name: "Skip silences: S" }).click();
    await page.keyboard.press("x");
    await expect(editor.getByRole("button", { name: "Skip silences: X" }))
      .toBeVisible();
    await expect(editor.getByText("· changed")).toBeVisible();
    await page.reload();
    await openFixture(page, { width: 1280, silenceCount: 3 });
    editor = await openEditor(page);
    await expect(editor.getByRole("button", { name: "Skip silences: X" }))
      .toBeVisible();
    await page.keyboard.press("Escape");
    await page.keyboard.press("x");
    const skip = page.getByRole("button", { name: "Skip silences" });
    await expect(skip).toHaveAttribute("aria-pressed", "false");
  });

  test("a taken key asks, and Replace moves it", async ({ page }) => {
    await page.goto("/");
    const editor = await openEditor(page);
    const split = { name: "Split or add silent region: B" };
    await editor.getByRole("button", split).click();
    await page.keyboard.press("s");
    const alert = editor.getByRole("alert");
    await expect(alert).toHaveText(/S is already used by “Skip silences”/);
    await alert.getByRole("button", { name: "Replace" }).click();
    await expect(editor.getByRole("button", {
      name: "Split or add silent region: S",
    })).toBeVisible();
    const unset = editor.getByRole("button", {
      name: "Set Skip silences",
      exact: true,
    });
    await expect(unset).toHaveText("Not set");
  });

  test("Tab can be assigned, Backspace clears and Esc cancels", async ({
    page,
  }) => {
    await page.goto("/");
    const editor = await openEditor(page);
    await editor.getByRole("button", { name: "Zoom to fit: Shift Z" }).click();
    await page.keyboard.press("Tab");
    await expect(editor.getByRole("alert")).toHaveCount(0);
    await editor.getByRole("button", { name: "Zoom to fit: Tab" }).click();
    await page.keyboard.press("Escape");
    await expect(editor).toBeVisible();
    await expect(editor.getByText("Press keys…")).toHaveCount(0);
    await editor.getByRole("button", { name: "Zoom to fit: Tab" }).click();
    await page.keyboard.press("Backspace");
    const unset = editor.getByRole("button", {
      name: "Set Zoom to fit",
      exact: true,
    });
    await expect(unset).toHaveText("Not set");
  });

  test("reset brings back the defaults", async ({ page }) => {
    await page.goto("/");
    const editor = await openEditor(page);
    await editor.getByRole("button", { name: "Zoom in: =" }).click();
    await page.keyboard.press("i");
    await editor.getByRole("button", { name: "Reset Zoom in" }).click();
    await expect(editor.getByRole("button", { name: "Zoom in: =" }))
      .toBeVisible();
    await editor.getByRole("button", { name: "Undo: Ctrl Z" }).click();
    await page.keyboard.press("u");
    await editor.getByRole("button", { name: "Reset all" }).click();
    await editor.getByRole("alert").getByRole("button", { name: "Reset all" })
      .click();
    await expect(editor.getByRole("button", { name: "Undo: Ctrl Z" }))
      .toBeVisible();
    await expect(editor.getByText("· changed")).toHaveCount(0);
  });
});
