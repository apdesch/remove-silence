import { describe, expect, it } from "vitest";

import errorResponse from "@/lib/errors/errorResponse";

describe("errorResponse", () => {
  it("sends the code, the message and the status", async () => {
    const response = errorResponse("too-large", 413);
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({
      error: "too-large",
      message: "That file is larger than the upload limit.",
    });
  });
});
