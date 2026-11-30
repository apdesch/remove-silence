import { describe, expect, it } from "vitest";
import parseExportRequest from "@/lib/export/parseExportRequest";

describe("parseExportRequest", () => {
  it("reads the format and tidies the kept ranges", () => {
    const body = {
      format: "mp4",
      mode: "gaps",
      kept: [{ start: 40, end: 50 }, { start: 0, end: 40 }],
    };
    expect(parseExportRequest(body)).toEqual({
      format: "mp4",
      mode: "gaps",
      kept: [{ start: 0, end: 50 }],
    });
  });

  it("turns away unknown formats, empty edits and bad ranges", () => {
    const range = { start: 0, end: 10 };
    const wav = { format: "wav", mode: "ripple" };
    expect(parseExportRequest({ ...wav, format: "avi", kept: [range] }))
      .toBeNull();
    expect(parseExportRequest({ ...wav, mode: "both", kept: [range] }))
      .toBeNull();
    expect(parseExportRequest({ ...wav, kept: [] })).toBeNull();
    const backwards = { start: 9, end: 3 };
    expect(parseExportRequest({ ...wav, kept: [backwards] })).toBeNull();
    const fraction = { start: 0.5, end: 3 };
    expect(parseExportRequest({ ...wav, kept: [fraction] })).toBeNull();
    expect(parseExportRequest("wav")).toBeNull();
  });
});
