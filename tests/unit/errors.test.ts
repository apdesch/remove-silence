import { describe, expect, it } from "vitest";
import { errorResponse, getErrorMessage } from "@/lib/errors";

const GENERIC = "Something went wrong. Please try again.";

describe("getErrorMessage", () => {
  it("returns the short message for a known code", () => {
    expect(getErrorMessage("no-audio")).toBe("That file has no audio track.");
  });

  it("never shows raw or unknown errors", () => {
    expect(getErrorMessage("ENOSPC: no space left on device")).toBe(GENERIC);
    expect(getErrorMessage("toString")).toBe(GENERIC);
    expect(getErrorMessage(undefined)).toBe(GENERIC);
    expect(getErrorMessage({ error: "x" })).toBe(GENERIC);
  });

  it("keeps every message to one short sentence", () => {
    const codes = [
      "forbidden",
      "too-large",
      "empty",
      "write-failed",
      "unreadable",
      "no-audio",
      "invalid-duration",
      "not-found",
      "storage-unsafe",
      "unexpected"
    ];
    codes.forEach((code) => {
      const message = getErrorMessage(code);
      expect(message.length).toBeLessThanOrEqual(80);
      expect(message).not.toMatch(/!|undefined|NaN/);
    });
  });
});

describe("errorResponse", () => {
  it("sends the code, the message and the status", async () => {
    const response = errorResponse("too-large", 413);
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({
      error: "too-large",
      message: "That file is larger than the upload limit."
    });
  });
});
