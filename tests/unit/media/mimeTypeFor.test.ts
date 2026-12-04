import { describe, expect, it } from "vitest";

import mimeTypeFor from "@/lib/media/mimeTypeFor";

describe("mimeTypeFor", () => {
  it("picks video or audio types from ffprobe format names", () => {
    const mp4 = "mov,mp4,m4a,3gp,3g2,mj2";
    expect(mimeTypeFor(mp4, true)).toBe("video/mp4");
    expect(mimeTypeFor(mp4, false)).toBe("audio/mp4");
    expect(mimeTypeFor("matroska,webm", true)).toBe("video/webm");
    expect(mimeTypeFor("ogg", false)).toBe("audio/ogg");
  });

  it("maps audio-only formats", () => {
    expect(mimeTypeFor("mp3", false)).toBe("audio/mpeg");
    expect(mimeTypeFor("wav", false)).toBe("audio/wav");
    expect(mimeTypeFor("flac", false)).toBe("audio/flac");
  });

  it("falls back for unknown formats", () => {
    expect(mimeTypeFor("avi", true)).toBe("application/octet-stream");
  });
});
