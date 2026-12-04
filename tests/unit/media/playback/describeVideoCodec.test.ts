import { describe, expect, it } from "vitest";

import describeVideoCodec from "@/lib/media/playback/describeVideoCodec";

describe("describeVideoCodec", () => {
  it("names ProRes by its profile", () => {
    const name = describeVideoCodec({ codec: "prores", profile: "HQ" });
    expect(name).toBe("ProRes 422 HQ");
    const xq = describeVideoCodec({ codec: "prores", profile: "4444 XQ" });
    expect(xq).toBe("ProRes 4444 XQ");
  });

  it("falls back to plain ProRes for an unknown profile", () => {
    const name = describeVideoCodec({ codec: "prores", profile: null });
    expect(name).toBe("ProRes");
  });

  it("names DNxHR apart from DNxHD", () => {
    const hqx = describeVideoCodec({ codec: "dnxhd", profile: "DNXHR HQX" });
    expect(hqx).toBe("DNxHR HQX");
    const dnxhd = describeVideoCodec({ codec: "dnxhd", profile: null });
    expect(dnxhd).toBe("DNxHD");
  });

  it("names common codecs, and upper-cases the rest", () => {
    const h264 = describeVideoCodec({ codec: "h264", profile: "High" });
    expect(h264).toBe("H.264");
    const other = describeVideoCodec({ codec: "cfhd", profile: null });
    expect(other).toBe("CFHD");
  });
});
