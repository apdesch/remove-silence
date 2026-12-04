import { describe, expect, it } from "vitest";

import sanitizeFileName from "@/lib/media/sanitizeFileName";

describe("sanitizeFileName", () => {
  it("keeps normal names, including spaces and unicode", () => {
    const name = "interview take 3.mp4";
    expect(sanitizeFileName(name)).toBe(name);
    expect(sanitizeFileName("entrevista%C3%B1.mov")).toBe("entrevistañ.mov");
  });

  it("strips folders so a name can never point elsewhere", () => {
    expect(sanitizeFileName("../../etc/passwd")).toBe("passwd");
    expect(sanitizeFileName("C:\\Users\\me\\clip.wav")).toBe("clip.wav");
    expect(sanitizeFileName("..%2F..%2Fsecret")).toBe("secret");
  });

  it("removes control characters and trims", () => {
    expect(sanitizeFileName("  clip\u0000\u001f.mp4  ")).toBe("clip.mp4");
  });

  it("limits the length", () => {
    expect(sanitizeFileName("a".repeat(400))).toHaveLength(255);
  });

  it("falls back for empty or unusable names", () => {
    expect(sanitizeFileName(null)).toBe("untitled");
    expect(sanitizeFileName("   ")).toBe("untitled");
    expect(sanitizeFileName("..")).toBe("untitled");
    expect(sanitizeFileName("%E0%A4%A")).toBe("%E0%A4%A");
  });
});
