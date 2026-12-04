import { describe, expect, it } from "vitest";

import describeVendorFormat from "@/lib/media/describeVendorFormat";

describe("describeVendorFormat", () => {
  it("explains Blackmagic RAW in the spec's words", () => {
    expect(describeVendorFormat("interview.braw")).toBe(
      "interview.braw can’t be opened here. Blackmagic RAW needs "
        + "Blackmagic’s own software. Export a ProRes or H.264 copy from "
        + "DaVinci Resolve, then add that file.",
    );
  });

  it("explains RED R3D, whatever the extension's case", () => {
    const message = describeVendorFormat("A001_C002.R3D");
    expect(message).toContain("RED R3D needs RED’s own software.");
    expect(message).toContain("REDCINE-X PRO or DaVinci Resolve");
  });

  it("leaves other files alone", () => {
    expect(describeVendorFormat("interview.mov")).toBeNull();
    expect(describeVendorFormat("braw")).toBeNull();
  });
});
