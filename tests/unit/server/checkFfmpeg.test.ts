import { describe, expect, it } from "vitest";

import checkFfmpeg from "@/lib/server/checkFfmpeg";
import parseVersion from "@/lib/server/parseVersion";

describe("parseVersion", () => {
  it("reads the version from the first line", () => {
    const output = "ffmpeg version 6.1.1-3ubuntu5 Copyright (c) 2000-2023";
    expect(parseVersion(output)).toBe("6.1.1-3ubuntu5");
    expect(parseVersion("ffprobe version n7.0 Copyright")).toBe("n7.0");
  });

  it("returns null for unexpected output", () => {
    expect(parseVersion("")).toBeNull();
    expect(parseVersion("command not found")).toBeNull();
  });
});

describe("checkFfmpeg", () => {
  it("finds ffmpeg and ffprobe on this machine", async () => {
    const status = await checkFfmpeg();
    expect(status.isReady).toBe(true);
    expect(status.ffmpegVersion).toEqual(expect.any(String));
    expect(status.ffprobeVersion).toEqual(expect.any(String));
  });
});
