import { afterEach, beforeEach, describe, expect, it } from "vitest";

import withLocalGuard from "@/lib/server/withLocalGuard";

const address = "10.0.0.16:3000";
const newToken = "b".repeat(32);
const oldToken = "a".repeat(32);

const handler = withLocalGuard(async () => new Response("ok"));

const phoneRequest = (path: string, cookieToken: string) => {
  return new Request(`http://${address}${path}`, {
    headers: {
      host: address,
      cookie: `lanToken=${cookieToken}`,
      "sec-fetch-site": "none",
    },
  });
};

describe("withLocalGuard in LAN mode", () => {
  beforeEach(() => {
    process.env.lanAddress = address;
    process.env.lanToken = newToken;
  });

  afterEach(() => {
    delete process.env.lanAddress;
    delete process.env.lanToken;
  });

  it("lets the new sign-in link in over an old cookie", async () => {
    const link = phoneRequest(`/api/lan?lanToken=${newToken}`, oldToken);
    expect((await handler(link, {})).status).toBe(200);
  });

  it("accepts the cookie alone and refuses an old one", async () => {
    const current = phoneRequest("/api/media", newToken);
    expect((await handler(current, {})).status).toBe(200);
    const stale = phoneRequest("/api/media", oldToken);
    expect((await handler(stale, {})).status).toBe(403);
  });
});
