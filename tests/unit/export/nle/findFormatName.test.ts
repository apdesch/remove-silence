import { describe, expect, it } from "vitest";

import findFormatName from "@/lib/export/nle/findFormatName";

const ntsc = { numerator: 30000, denominator: 1001 };
const hd = { width: 1920, height: 1080 };

describe("findFormatName", () => {
  it("names a standard size and rate as Final Cut does", () => {
    expect(findFormatName(ntsc, hd)).toBe("FFVideoFormat1080p2997");
    expect(findFormatName({ numerator: 25, denominator: 1 }, hd))
      .toBe("FFVideoFormat1080p25");
    expect(findFormatName(ntsc, { width: 3840, height: 2160 }))
      .toBe("FFVideoFormat3840x2160p2997");
  });

  it("has no name for a size Final Cut doesn't list", () => {
    expect(findFormatName(ntsc, { width: 640, height: 360 })).toBeNull();
  });

  it("has no name for a rate Final Cut doesn't list", () => {
    expect(findFormatName({ numerator: 15, denominator: 1 }, hd)).toBeNull();
  });
});
