import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const API_DIRECTORY = join(process.cwd(), "app", "api");
const guardCall = /withLocalGuard(<[^>]+>)?\(/;

const findRouteFiles = async () => {
  const entries = await readdir(API_DIRECTORY, {
    recursive: true,
    withFileTypes: true
  });
  return entries
    .filter((entry) => entry.isFile() && entry.name === "route.ts")
    .map((entry) => join(entry.parentPath, entry.name));
};

describe("API routes", () => {
  it("all wrap their handlers in withLocalGuard", async () => {
    const files = await findRouteFiles();
    const sources = await Promise.all(files.map((file) => {
      return readFile(file, "utf8");
    }));
    const unguarded = files.filter((_, index) => {
      return !guardCall.test(sources[index] ?? "");
    });
    expect(files.length).toBeGreaterThan(0);
    expect(unguarded).toEqual([]);
  });
});
