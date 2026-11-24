import { describe, expect, it } from "vitest";
import parsePlaybackSettings from "@/lib/settings/parsePlaybackSettings";

const defaults = { follow: "scroll", hoverPlayhead: false, snapping: true };

describe("parsePlaybackSettings", () => {
  it("returns the defaults when nothing is stored", () => {
    expect(parsePlaybackSettings(null)).toEqual(defaults);
  });

  it("reads stored settings", () => {
    const stored = '{"follow":"fixed","hoverPlayhead":true,"snapping":false}';
    expect(parsePlaybackSettings(stored)).toEqual({
      follow: "fixed",
      hoverPlayhead: true,
      snapping: false,
    });
  });

  it("falls back per field and on broken JSON", () => {
    const stored = '{"follow":"sideways","hoverPlayhead":true}';
    const expected = { ...defaults, hoverPlayhead: true };
    expect(parsePlaybackSettings(stored)).toEqual(expected);
    expect(parsePlaybackSettings("{not json")).toEqual(defaults);
  });
});
