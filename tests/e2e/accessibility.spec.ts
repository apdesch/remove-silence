import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";

// An open menu or dialog is modal: Radix hides the rest of the page from
// screen readers while focus stays inside, so only the popup is checked.
const expectNoViolations = async (page: Page, scope?: string) => {
  const builder = new AxeBuilder({ page });
  if (scope) builder.include(scope);
  const { violations } = await builder.analyze();
  const found = violations.map((violation) => {
    const targets = violation.nodes.map((node) => node.target.join(" "));
    return `${violation.id}: ${targets.join(", ")}`;
  });
  expect(found).toEqual([]);
};

type Scheme = "light" | "dark";
const schemes: readonly Scheme[] = ["light", "dark"];

test.describe("with a mouse", () => {
  test.skip(({ isMobile }) => isMobile);

  for (const scheme of schemes) {
    test(`the main screens pass an accessibility audit, ${scheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto("/");
      await expectNoViolations(page);
      await openFixture(page, { width: 1280, silenceCount: 3 });
      await page.getByRole("button", { name: /^Silence 1/ }).click();
      await expectNoViolations(page);
      await page.getByRole("button", { name: "Export", exact: true }).click();
      await expectNoViolations(page, "[role=menu]");
      await page.keyboard.press("Escape");
      const settings = { name: "Settings", exact: true };
      await page.getByRole("button", settings).click();
      await expectNoViolations(page, "[role=menu]");
      await page.getByRole("menuitem", { name: /Keyboard shortcuts/ }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expectNoViolations(page, "[role=dialog]");
    });
  }
});

test.describe("on a phone", () => {
  test.skip(({ isMobile }) => !isMobile);

  test("the workspace and Detection pass an accessibility audit", async ({
    page,
  }) => {
    await openFixture(page, { silenceCount: 3 });
    await expectNoViolations(page);
    await page.getByRole("button", { name: "Show detection settings" }).tap();
    await expect(page.getByRole("slider", { name: "Threshold" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("every header button is a 44 px touch target", async ({ page }) => {
    for (const isFileOpen of [false, true]) {
      if (isFileOpen) await openFixture(page);
      if (!isFileOpen) await page.goto("/");
      const buttons = page.getByRole("banner").getByRole("button");
      await expect(buttons.first()).toBeVisible();
      const sizes = await buttons.evaluateAll((elements) => {
        return elements.map((element) => {
          const box = element.getBoundingClientRect();
          return Math.min(box.width, box.height);
        });
      });
      expect(sizes.filter((size) => size < 44)).toEqual([]);
    }
  });

  test("the Settings sheet passes, light and dark", async ({ page }) => {
    await openFixture(page, { silenceCount: 3 });
    for (const scheme of schemes) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.getByRole("button", { name: "Settings", exact: true }).tap();
      await expect(page.getByRole("dialog", { name: "Settings" }))
        .toBeVisible();
      await expectNoViolations(page, "[role=dialog]");
      await page.getByRole("button", { name: /^Theme/ }).tap();
      await expectNoViolations(page, "[role=dialog]");
      await page.keyboard.press("Escape");
    }
  });

  test("the Export sheet passes, both pages", async ({ page }) => {
    await openFixture(page, { silenceCount: 3 });
    await page.getByRole("button", { name: "Export", exact: true }).tap();
    await expect(page.getByRole("dialog", { name: "Export" })).toBeVisible();
    await expectNoViolations(page, "[role=dialog]");
    await page.getByRole("button", { name: "Export to editor" }).tap();
    await expectNoViolations(page, "[role=dialog]");
  });
});
