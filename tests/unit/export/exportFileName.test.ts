import { describe, expect, it } from "vitest";

import exportFileName from "@/lib/export/exportFileName";

describe("exportFileName", () => {
  it("adds -cut and the export's extension", () => {
    expect(exportFileName("interview.mov", "mp4")).toBe("interview-cut.mp4");
    expect(exportFileName("take 1.final.wav", "ogg")).toBe(
      "take 1.final-cut.ogg",
    );
  });

  it("copes with names without an extension", () => {
    expect(exportFileName("interview", "wav")).toBe("interview-cut.wav");
    expect(exportFileName(".wav", "wav")).toBe(".wav-cut.wav");
  });
});
