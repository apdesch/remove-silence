import { expect  } from "@playwright/test";

import type { Page } from "@playwright/test";

const brokenValuePattern = /\b(NaN|undefined|Infinity|null)\b/;

const expectNoBrokenValues = async (page: Page) => {
  const pageText = await page.locator("body").innerText();
  expect(pageText).not.toMatch(brokenValuePattern);
};

export default expectNoBrokenValues;
