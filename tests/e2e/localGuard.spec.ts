import { expect, test } from "@playwright/test";

test("API rejects requests from other origins", async ({ request }) => {
  const headers = { origin: "https://evil.example" };
  const response = await request.get("/api/health", { headers });
  expect(response.status()).toBe(403);
});
