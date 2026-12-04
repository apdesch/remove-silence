import { describe, expect, it } from "vitest";

import isLocalRequest from "@/lib/security/isLocalRequest";

const request = (overrides = {}) => {
  return isLocalRequest({
    host: "127.0.0.1:3000",
    origin: null,
    fetchSite: null,
    ...overrides,
  });
};

describe("isLocalRequest", () => {
  it("allows local hosts with or without a matching origin", () => {
    expect(request()).toBe(true);
    expect(request({ host: "localhost:3000" })).toBe(true);
    expect(request({ host: "[::1]:3000" })).toBe(true);
    expect(request({ origin: "http://127.0.0.1:3000" })).toBe(true);
    expect(request({ fetchSite: "same-origin" })).toBe(true);
  });

  it("blocks other hosts, including DNS rebinding names", () => {
    expect(request({ host: "evil.example:3000" })).toBe(false);
    expect(request({ host: "127.0.0.1.evil.example" })).toBe(false);
    expect(request({ host: "192.168.1.20:3000" })).toBe(false);
    expect(request({ host: null })).toBe(false);
    expect(request({ host: "" })).toBe(false);
  });

  it("blocks requests from other origins", () => {
    expect(request({ origin: "https://evil.example" })).toBe(false);
    expect(request({ origin: "http://127.0.0.1:4000" })).toBe(false);
    expect(request({ origin: "null" })).toBe(false);
  });

  it("blocks cross-site browser requests", () => {
    expect(request({ fetchSite: "cross-site" })).toBe(false);
  });
});
