import { expect, test, type Page } from "@playwright/test";

const backgroundOf = async (page: Page) => {
  return page.evaluate(() => getComputedStyle(document.body).backgroundColor);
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
