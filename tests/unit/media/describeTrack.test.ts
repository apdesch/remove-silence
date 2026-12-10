import { describe, expect, it } from "vitest";

import describeTrack from "@/lib/media/describeTrack";

describe("describeTrack", () => {
  it("says the first track is used, out of how many", () => {
    expect(describeTrack(3)).toEqual({
      full: "Audio track 1 of 3",
      short: "Track 1 of 3",
      tiny: "Track 1/3",
    });
  });
});
