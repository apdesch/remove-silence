import { describe, expect, it } from "vitest";
import parsePlaybackSettings from "@/lib/settings/parsePlaybackSettings";

const defaults = {
  follow: "scroll",
  hoverPlayhead: false,
  snapping: true,
  skipSilences: false,
  loop: false,
  scrubAudio: true,
  tapePitch: false,
};

describe("parsePlaybackSettings", () => {
  it("returns the defaults when nothing is stored", () => {
    expect(parsePlaybackSettings(null)).toEqual(defaults);
  });

  it("reads stored settings", () => {
    const settings = {
      follow: "fixed",
      hoverPlayhead: true,
      snapping: false,
      skipSilences: true,
      loop: true,
      scrubAudio: false,
      tapePitch: true,
    };
    const stored = JSON.stringify(settings);
    expect(parsePlaybackSettings(stored)).toEqual(settings);
  });

  it("falls back per field and on broken JSON", () => {
    const stored = '{"follow":"sideways","hoverPlayhead":true}';
    const expected = { ...defaults, hoverPlayhead: true };
    expect(parsePlaybackSettings(stored)).toEqual(expected);
    expect(parsePlaybackSettings("{not json")).toEqual(defaults);
  });
});
