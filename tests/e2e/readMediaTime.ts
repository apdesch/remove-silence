import type { Page } from "@playwright/test";

// The media element's position in seconds, or -1 without one.
const readMediaTime = (page: Page) => {
  return page.evaluate(() => {
    const media = document.querySelector("audio, video");
    return media instanceof HTMLMediaElement ? media.currentTime : -1;
  });
};

export default readMediaTime;
