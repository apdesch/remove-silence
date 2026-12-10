import { describe, expect, it } from "vitest";

import chooseContainer from "@/lib/export/chooseContainer";

const muxerFor = (fileName: string, ...codecs: readonly string[]) => {
  return chooseContainer(fileName, codecs).muxer;
};

describe("chooseContainer", () => {
  it("keeps the file's own container, whatever the case of its name", () => {
    expect(chooseContainer("Talk.MP4", ["h264", "aac"])).toEqual({
      extension: "mp4",
      muxer: "mp4",
    });
    expect(muxerFor("talk.webm", "vp8", "opus")).toBe("webm");
    expect(muxerFor("talk.webm", "vp9", "vorbis")).toBe("webm");
    expect(muxerFor("talk.mxf", "mpeg2video", "pcm_s24le")).toBe("mxf");
  });

  it("uses Matroska when the container can't hold a codec", () => {
    expect(muxerFor("talk.webm", "h264", "aac")).toBe("matroska");
    expect(muxerFor("talk.mp4", "vp8", "opus")).toBe("matroska");
    expect(muxerFor("talk.ogg", "h264", "vorbis")).toBe("matroska");
    expect(muxerFor("talk.m4a", "mp3")).toBe("matroska");
  });

  it("uses Matroska for a name it doesn't know", () => {
    expect(muxerFor("talk.mts", "h264", "ac3")).toBe("matroska");
    expect(muxerFor("webm", "vp8", "opus")).toBe("matroska");
  });
});
