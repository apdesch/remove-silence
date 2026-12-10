import { expect } from "@playwright/test";

import type { Page } from "@playwright/test";

// WebKit's Linux build loses a seek that starts before the last one lands,
// so keys that move the playhead wait for it.
const waitForSeek = async (page: Page) => {
  const isSeeking = () => page.evaluate(() => {
    const media = document.querySelector("audio, video");
    return media instanceof HTMLMediaElement && media.seeking;
  });
  await expect.poll(isSeeking).toBe(false);
};

export default waitForSeek;
