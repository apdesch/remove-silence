import { describe, expect, it } from "vitest";

import sourceEncoding from "@/lib/export/sourceEncoding";

const base = {
  fileName: "interview.mov",
  videoCodec: "prores",
  videoProfile: "HQ",
  audioCodec: "pcm_s16le",
};

describe("sourceEncoding", () => {
  it("keeps ProRes's profile and PCM's sample format", () => {
    const encoding = sourceEncoding(base);
    expect(encoding).toMatchObject({ extension: "mov", muxer: "mov" });
    expect(encoding.video).toEqual(expect.arrayContaining(["prores_ks", "3"]));
    expect(encoding.audio).toEqual(["-c:a", "pcm_s16le"]);
  });

  it("matches common codecs to their encoders", () => {
    const webm = { ...base, fileName: "clip.webm", videoCodec: "vp9" };
    const encoding = sourceEncoding({ ...webm, audioCodec: "opus" });
    expect(encoding.muxer).toBe("webm");
    expect(encoding.video).toContain("libvpx-vp9");
    expect(encoding.audio).toContain("libopus");
  });

  it("keeps VP8, which a WebM holds and an MP4 doesn't", () => {
    const vp8 = { ...base, videoCodec: "vp8", audioCodec: "vorbis" };
    const webm = sourceEncoding({ ...vp8, fileName: "clip.webm" });
    expect(webm).toMatchObject({ extension: "webm", muxer: "webm" });
    expect(webm.video).toContain("libvpx");
    const mp4 = sourceEncoding({ ...vp8, fileName: "clip.mp4" });
    expect(mp4).toMatchObject({ extension: "mkv", muxer: "matroska" });
    expect(mp4.video).toContain("libvpx");
  });

  it("writes a Blu-ray's PCM as PCM that Matroska holds", () => {
    const disc = { ...base, fileName: "a.m2ts", videoCodec: "h264" };
    const encoding = sourceEncoding({ ...disc, audioCodec: "pcm_bluray" });
    expect(encoding.audio).toEqual(["-c:a", "pcm_s24le"]);
  });

  it("tags HEVC as hvc1 in MP4 and QuickTime only", () => {
    const hevc = { ...base, fileName: "a.mp4", videoCodec: "hevc" };
    expect(sourceEncoding(hevc).video).toContain("hvc1");
    const mkv = { ...hevc, fileName: "a.mkv" };
    expect(sourceEncoding(mkv).video).not.toContain("hvc1");
  });

  it("turns DNxHD into DNxHR HQ and keeps DNxHR's profile", () => {
    const dnxhd = { ...base, videoCodec: "dnxhd", videoProfile: "DNXHD" };
    expect(sourceEncoding(dnxhd).video).toContain("dnxhr_hq");
    const hqx = { ...dnxhd, videoProfile: "DNXHR HQX" };
    expect(sourceEncoding(hqx).video).toContain("dnxhr_hqx");
  });

  it("falls back to Matroska, H.264 and AAC for the unusual", () => {
    const odd = {
      fileName: "clip.xyz",
      videoCodec: "cinepak",
      videoProfile: null,
      audioCodec: "wmapro",
    };
    const encoding = sourceEncoding(odd);
    expect(encoding.muxer).toBe("matroska");
    expect(encoding.video).toContain("libx264");
    expect(encoding.audio).toContain("aac");
  });
});
