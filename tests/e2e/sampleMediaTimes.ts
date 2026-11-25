import type { Page } from "@playwright/test";

// The media's position every 60 ms, 60 times (about 3.6 s of playback),
// to check where playback went and where it never went.
const sampleMediaTimes = (page: Page) => {
  return page.evaluate(async () => {
    const media = document.querySelector("audio, video");
    const times: number[] = [];
    if (!(media instanceof HTMLMediaElement)) return times;
    for (let index = 0; index < 60; index += 1) {
      times.push(media.currentTime);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    return times;
  });
};

export default sampleMediaTimes;
