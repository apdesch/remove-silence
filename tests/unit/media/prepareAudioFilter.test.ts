import { describe, expect, it } from "vitest";

import prepareAudioFilter from "@/lib/media/prepareAudioFilter";

const audio = { offsetSamples: 0, hasInvalidSamples: false };

const silenced =
  "aeval='if(isnan(val(ch))+isinf(val(ch)),0,val(ch))':c=same";

describe("prepareAudioFilter", () => {
  it("adds silence before sound that starts after the picture", () => {
    expect(prepareAudioFilter({ ...audio, offsetSamples: 24_000 }))
      .toBe("adelay=delays=24000S:all=1,asetpts=N/SR/TB");
  });

  it("leaves out sound from before the picture", () => {
    expect(prepareAudioFilter({ ...audio, offsetSamples: -805 }))
      .toBe("atrim=start_sample=805,asetpts=N/SR/TB");
  });

  it("silences invalid samples before anything else", () => {
    const invalid = { ...audio, hasInvalidSamples: true };
    expect(prepareAudioFilter(invalid)).toBe(silenced);
    expect(prepareAudioFilter({ ...invalid, offsetSamples: 480 }))
      .toBe(`${silenced},adelay=delays=480S:all=1,asetpts=N/SR/TB`);
  });

  it("is null for sound that needs nothing", () => {
    expect(prepareAudioFilter(audio)).toBeNull();
  });
});
