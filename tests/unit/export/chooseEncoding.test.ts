import { describe, expect, it } from "vitest";

import chooseEncoding from "@/lib/export/chooseEncoding";

const prores = {
  fileName: "interview.mov",
  videoCodec: "prores",
  videoProfile: "HQ",
  audioCodec: "pcm_s16le",
};

describe("chooseEncoding", () => {
  it("makes MP4 as H.264 with AAC", () => {
    const encoding = chooseEncoding("mp4", prores);
    expect(encoding.muxer).toBe("mp4");
    expect(encoding.video).toContain("libx264");
    expect(encoding.audio).toContain("aac");
  });

  it("makes QuickTime as ProRes 422 with PCM", () => {
    const encoding = chooseEncoding("mov", prores);
    expect(encoding.video).toEqual(expect.arrayContaining(["prores_ks", "2"]));
    expect(encoding.audio).toEqual(["-c:a", "pcm_s16le"]);
  });

  it("keeps a PCM source's own sample format in QuickTime and WAV", () => {
    const pcm = (format: "mov" | "wav", audioCodec: string) => {
      return chooseEncoding(format, { ...prores, audioCodec }).audio;
    };
    expect(pcm("wav", "pcm_f32le")).toEqual(["-c:a", "pcm_f32le"]);
    expect(pcm("mov", "pcm_s24le")).toEqual(["-c:a", "pcm_s24le"]);
    expect(pcm("wav", "pcm_s16le")).toEqual(["-c:a", "pcm_s16le"]);
    expect(pcm("wav", "pcm_f32be")).toEqual(["-c:a", "pcm_f32le"]);
  });

  it("writes decoded audio as 24-bit PCM", () => {
    const aac = { ...prores, audioCodec: "aac" };
    expect(chooseEncoding("wav", aac).audio).toEqual(["-c:a", "pcm_s24le"]);
    const unsigned = { ...prores, audioCodec: "pcm_u8" };
    expect(chooseEncoding("mov", unsigned).audio)
      .toEqual(["-c:a", "pcm_s24le"]);
  });

  it("gives audio formats no picture", () => {
    expect(chooseEncoding("wav", prores).video).toBeNull();
    expect(chooseEncoding("ogg", prores).audio).toContain("libvorbis");
    expect(chooseEncoding("mp3", prores)).toMatchObject({
      muxer: "mp3",
      video: null,
    });
  });

  it("never adds a picture to an audio-only file", () => {
    const audioOnly = { ...prores, fileName: "take.wav", videoCodec: null };
    expect(chooseEncoding("mp4", audioOnly).video).toBeNull();
  });
});
