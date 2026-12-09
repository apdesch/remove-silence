import { describe, expect, it } from "vitest";

import parsePlaybackSettings from "@/lib/settings/parsePlaybackSettings";

const defaults = {
  follow: "scroll",
  hoverPlayhead: false,
  snapping: true,
  skipSilences: true,
  loop: false,
  scrubAudio: true,
  tapePitch: false,
  speed: 1,
  volume: 1,
  volumeBeforeSilence: 1,
  fadeAudio: true,
  volumeMeter: true,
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
      skipSilences: false,
      loop: true,
      scrubAudio: false,
      tapePitch: true,
      speed: 1.5,
      volume: 0.4,
      volumeBeforeSilence: 0.25,
      fadeAudio: false,
      volumeMeter: false,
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

  it("only takes a speed from the speed menu", () => {
    expect(parsePlaybackSettings('{"speed":3}').speed).toBe(1);
    expect(parsePlaybackSettings('{"speed":0.75}').speed).toBe(0.75);
  });

  it("keeps the volume between silent and full", () => {
    expect(parsePlaybackSettings('{"volume":2}').volume).toBe(1);
    expect(parsePlaybackSettings('{"volume":0}').volume).toBe(0);
  });
});
