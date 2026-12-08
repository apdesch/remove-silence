import { describe, expect, it } from "vitest";

import isLanRequest from "@/lib/security/isLanRequest";

const lan = { address: "10.0.0.16:3000", token: "a".repeat(32) };

const phone = {
  host: "10.0.0.16:3000",
  origin: "https://10.0.0.16:3000",
  fetchSite: "same-origin",
  token: "a".repeat(32),
};

describe("isLanRequest", () => {
  it("lets a phone in at the printed address with the token", () => {
    expect(isLanRequest(phone, lan)).toBe(true);
    expect(isLanRequest({ ...phone, origin: null }, lan)).toBe(true);
  });

  it("turns away a wrong, short or missing token", () => {
    expect(isLanRequest({ ...phone, token: "b".repeat(32) }, lan)).toBe(false);
    expect(isLanRequest({ ...phone, token: "a" }, lan)).toBe(false);
    expect(isLanRequest({ ...phone, token: null }, lan)).toBe(false);
  });

  it("turns away other addresses and other sites", () => {
    const otherHost = { ...phone, host: "10.0.0.99:3000" };
    expect(isLanRequest(otherHost, lan)).toBe(false);
    const otherSite = { ...phone, origin: "http://evil.test" };
    expect(isLanRequest(otherSite, lan)).toBe(false);
    const plainHttp = { ...phone, origin: "http://10.0.0.16:3000" };
    expect(isLanRequest(plainHttp, lan)).toBe(false);
    const crossSite = { ...phone, fetchSite: "cross-site" };
    expect(isLanRequest(crossSite, lan)).toBe(false);
  });

  it("is off unless the server was started in LAN mode", () => {
    expect(isLanRequest(phone, null)).toBe(false);
  });
});
