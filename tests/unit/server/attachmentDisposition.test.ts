import { describe, expect, it } from "vitest";

import attachmentDisposition from "@/lib/server/attachmentDisposition";

describe("attachmentDisposition", () => {
  it("names plain files directly", () => {
    expect(attachmentDisposition("interview-cut.mp4")).toBe(
      "attachment; filename=\"interview-cut.mp4\"; "
        + "filename*=UTF-8''interview-cut.mp4",
    );
  });

  it("gives old clients a safe name and others the exact one", () => {
    const header = attachmentDisposition("café \"take\".wav");
    expect(header).toContain("filename=\"caf_ _take_.wav\"");
    expect(header).toContain("filename*=UTF-8''caf%C3%A9%20%22take%22.wav");
  });
});
