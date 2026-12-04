import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

const backgroundOf = async (page: Page) => {
  return page.evaluate(() => getComputedStyle(document.body).backgroundColor);
};

// Themes sit in a submenu: → opens it, Enter chooses.
const chooseTheme = async (page: Page, name: string) => {
  await page.getByRole("menuitem", { name: /^Theme/ }).focus();
  await page.keyboard.press("ArrowRight");
  const option = page.getByRole("menuitemradio", { name });
  await expect(option).toBeVisible();
  await option.focus();
  await page.keyboard.press("Enter");
};

test.describe("default theme", () => {
  test("uses the light palette when the system is light", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "default");
    expect(await backgroundOf(page)).toBe("rgb(248, 250, 252)");
  });

  test("follows the system into dark mode", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    expect(await backgroundOf(page)).toBe("rgb(10, 10, 10)");
  });
});

test.describe("settings menu", () => {
  // A phone gets the Settings sheet instead (settingsSheet.spec.ts).
  test.skip(({ isMobile }) => isMobile);

  test("applies the chosen theme and appearance", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.getByRole("menuitemradio", { name: "Dark" }).click();
    await chooseTheme(page, "Everforest");
    const root = page.locator("html");
    await expect(root).toHaveAttribute("data-theme", "everforest");
    await expect(root).toHaveClass(/\bdark\b/);
    await expect(
      page.getByRole("menuitemradio", { name: "Everforest" }),
    ).toHaveAttribute("aria-checked", "true");
  });

  test("keeps the choice after a reload", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.getByRole("menuitemradio", { name: "Light" }).click();
    await chooseTheme(page, "Nord");
    await page.reload({ waitUntil: "commit" });
    const root = page.locator("html");
    await expect(root).toHaveAttribute("data-theme", "nord");
    await expect(root).toHaveClass(/\blight\b/);
    expect(await backgroundOf(page)).not.toBe("rgb(10, 10, 10)");
  });

  test("goes back to following the system", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.getByRole("menuitemradio", { name: "Dark" }).click();
    await page.getByRole("menuitemradio", { name: "System" }).click();
    await expect(page.locator("html")).not.toHaveClass(/\b(dark|light)\b/);
  });
});
