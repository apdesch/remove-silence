import { describe, expect, it } from "vitest";
import parseExportRequest from "@/lib/export/parseExportRequest";

describe("parseExportRequest", () => {
  it("reads the format and tidies the kept ranges", () => {
    const body = {
      format: "mp4",
      kept: [{ start: 40, end: 50 }, { start: 0, end: 40 }],
    };
    expect(parseExportRequest(body)).toEqual({
      format: "mp4",
      kept: [{ start: 0, end: 50 }],
    });
  });

  it("turns away unknown formats, empty edits and bad ranges", () => {
    const range = { start: 0, end: 10 };
    expect(parseExportRequest({ format: "avi", kept: [range] })).toBeNull();
    expect(parseExportRequest({ format: "wav", kept: [] })).toBeNull();
    const backwards = { start: 9, end: 3 };
    expect(parseExportRequest({ format: "wav", kept: [backwards] })).toBeNull();
    const fraction = { start: 0.5, end: 3 };
    expect(parseExportRequest({ format: "wav", kept: [fraction] })).toBeNull();
    expect(parseExportRequest("wav")).toBeNull();
  });
});
