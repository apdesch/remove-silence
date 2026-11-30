import { describe, expect, it } from "vitest";
import toAudioFrames from "@/lib/export/nle/toAudioFrames";
import buildSequence from "@/lib/timeline/buildSequence";

// Hundredths of a second: 0–1.5 s and 3–5 s of a 10 s file.
const kept = [{ start: 0, end: 150 }, { start: 300, end: 500 }];

describe("toAudioFrames", () => {
  it("puts audio on a 29.97 drop-frame timeline from zero", () => {
    const placed = toAudioFrames(buildSequence(kept, 1000, "ripple"), 1000);
    expect(placed).toMatchObject({
      rate: { numerator: 30000, denominator: 1001 },
      isDropFrame: true,
      startFrame: 0,
      // 10 s is 299.7 frames, rounded up.
      sourceFrames: 300,
    });
  });

  it("rounds each clip outward to whole frames, back to back", () => {
    const placed = toAudioFrames(buildSequence(kept, 1000, "ripple"), 1000);
    // 1.5 s is 44.96 frames → 45; 3 s is 89.91 → 89; 5 s is 149.85 → 150.
    expect(placed.clips).toEqual([
      { sourceIn: 0, sourceOut: 45, recordIn: 0 },
      { sourceIn: 89, sourceOut: 150, recordIn: 45 },
    ]);
    expect(placed.recordFrames).toBe(106);
  });

  it("keeps each clip at its source place with gaps", () => {
    const placed = toAudioFrames(buildSequence(kept, 1000, "gaps"), 1000);
    expect(placed.clips.map((clip) => clip.recordIn)).toEqual([0, 89]);
    expect(placed.recordFrames).toBe(300);
  });

  it("merges clips that touch once rounded", () => {
    const close = [{ start: 0, end: 150 }, { start: 151, end: 200 }];
    const placed = toAudioFrames(buildSequence(close, 1000, "ripple"), 1000);
    expect(placed.clips).toEqual([{ sourceIn: 0, sourceOut: 60, recordIn: 0 }]);
  });
});
