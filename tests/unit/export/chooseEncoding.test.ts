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
    expect(encoding.audio).toEqual(["-c:a", "pcm_s24le"]);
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
