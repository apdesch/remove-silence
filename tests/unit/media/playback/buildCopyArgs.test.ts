import { describe, expect, it } from "vitest";

import buildCopyArgs from "@/lib/media/playback/buildCopyArgs";

const paths = { sourcePath: "/m/source", outputPath: "/m/copy.mp4" };

describe("buildCopyArgs", () => {
  it("keeps every frame, scaled down to 1080p at most", () => {
    const args = buildCopyArgs({ ...paths, encoder: "libx264" });
    expect(args).toContain("passthrough");
    const filter = args[args.indexOf("-vf") + 1];
    expect(filter).toContain("min(1920,iw)");
    expect(filter).toContain("min(1080,ih)");
    expect(filter).toContain("format=yuv420p");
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
