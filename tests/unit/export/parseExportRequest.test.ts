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
      fades: false,
    });
  });

  it("reads fades, and keeps hard cuts when it's missing or junk", () => {
    const kept = [{ start: 0, end: 9 }];
    const body = { format: "wav", mode: "ripple", kept };
    expect(parseExportRequest({ ...body, fades: true })?.fades).toBe(true);
    expect(parseExportRequest(body)?.fades).toBe(false);
    expect(parseExportRequest({ ...body, fades: "yes" })?.fades).toBe(false);
  });

  it("turns away unknown formats, empty edits and bad ranges", () => {
    const range = { start: 0, end: 10 };
    const wav = { format: "wav", mode: "ripple" };
    expect(parseExportRequest({ ...wav, format: "avi", kept: [range] }))
      .toBeNull();
    expect(parseExportRequest({ ...wav, mode: "both", kept: [range] }))
      .toBeNull();
    expect(parseExportRequest({ ...wav, kept: [] })).toBeNull();
    const backward = { start: 9, end: 3 };
    expect(parseExportRequest({ ...wav, kept: [backward] })).toBeNull();
    const fraction = { start: 0.5, end: 3 };
    expect(parseExportRequest({ ...wav, kept: [fraction] })).toBeNull();
    expect(parseExportRequest("wav")).toBeNull();
  });
});
