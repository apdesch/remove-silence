import { describe, expect, it } from "vitest";

import buildCopyArgs from "@/lib/media/playback/buildCopyArgs";

const paths = {
  sourcePath: "/m/source",
  outputPath: "/m/copy.mp4",
  audio: { offsetSamples: 0, hasInvalidSamples: false },
};

describe("buildCopyArgs", () => {
  it("keeps every frame, scaled down to 1080p at most", () => {
    const args = buildCopyArgs({ ...paths, encoder: "libx264" });
    expect(args).toContain("passthrough");
    const filter = args[args.indexOf("-vf") + 1];
    expect(filter).toContain("min(1920,iw)");
    expect(filter).toContain("min(1080,ih)");
    expect(filter).toContain("format=yuv420p");
  });

  it("starts the sound and the picture together", () => {
    const args = buildCopyArgs({
      ...paths,
      encoder: "libx264",
      audio: { offsetSamples: 24_000, hasInvalidSamples: false },
    });
    expect(args[args.indexOf("-vf") + 1]).toMatch(/,setpts=PTS-STARTPTS$/);
    expect(args[args.indexOf("-af") + 1])
      .toBe("adelay=delays=24000S:all=1,asetpts=N/SR/TB");
  });

  it("keeps each frame's own time, with every encoder", () => {
    const args = buildCopyArgs({ ...paths, encoder: "h264_nvenc" });
    expect(args[args.indexOf("-enc_time_base") + 1]).toBe("1:120000");
    expect(args[args.indexOf("-bf") + 1]).toBe("0");
  });

  it("reads and writes plain file paths", () => {
    const args = buildCopyArgs({ ...paths, encoder: "libx264" });
    expect(args).toContain("file:/m/source");
    expect(args.at(-1)).toBe("file:/m/copy.mp4");
  });

  it("adds each encoder's own quality settings", () => {
    const software = buildCopyArgs({ ...paths, encoder: "libx264" });
    expect(software).toContain("-crf");
    const nvidia = buildCopyArgs({ ...paths, encoder: "h264_nvenc" });
    expect(nvidia).toContain("-forced-idr");
    expect(nvidia).not.toContain("-crf");
  });
});
