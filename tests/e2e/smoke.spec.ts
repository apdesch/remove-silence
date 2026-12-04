import { expect, test } from "@playwright/test";

import expectNoBrokenValues from "./expectNoBrokenValues";

test("renders the app shell", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Remove Silence");
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText("Remove Silence");
  await expectNoBrokenValues(page);
});

test("has no horizontal page scroll", async ({ page }) => {
  await page.goto("/");
  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasOverflow).toBe(false);
});
