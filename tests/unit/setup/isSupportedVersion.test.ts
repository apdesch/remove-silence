import { describe, expect, it } from "vitest";

import isSupportedVersion from "@/lib/setup/isSupportedVersion";

describe("isSupportedVersion", () => {
  it("accepts ffmpeg 6 and newer, with distro suffixes", () => {
    expect(isSupportedVersion("6.0")).toBe(true);
    expect(isSupportedVersion("6.1.1-3ubuntu5")).toBe(true);
    expect(isSupportedVersion("n7.0.2")).toBe(true);
    expect(isSupportedVersion("7.1-full_build-www.gyan.dev")).toBe(true);
  });

  it("turns away older releases", () => {
    expect(isSupportedVersion("4.4.2-0ubuntu0.22.04.1")).toBe(false);
    expect(isSupportedVersion("5.1.6-0+deb12u1")).toBe(false);
    expect(isSupportedVersion("n5.1")).toBe(false);
  });

  it("accepts git builds, which have no release number", () => {
    expect(isSupportedVersion("N-115000-g1234abcd")).toBe(true);
    expect(isSupportedVersion("2024-03-11-git-3d1860ec8d")).toBe(true);
  });
});
