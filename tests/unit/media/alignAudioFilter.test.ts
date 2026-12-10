import { describe, expect, it } from "vitest";

import alignAudioFilter from "@/lib/media/alignAudioFilter";

describe("alignAudioFilter", () => {
  it("adds silence before sound that starts after the picture", () => {
    expect(alignAudioFilter(24_000))
      .toBe("adelay=delays=24000S:all=1,asetpts=N/SR/TB");
  });

  it("leaves out sound from before the picture", () => {
    expect(alignAudioFilter(-805))
      .toBe("atrim=start_sample=805,asetpts=N/SR/TB");
  });

  it("is null when they start together", () => {
    expect(alignAudioFilter(0)).toBeNull();
  });
});
