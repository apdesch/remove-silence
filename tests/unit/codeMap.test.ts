import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const sourceFolders = ["app", "components", "lib", "workers", "scripts"];
const codeMap = readFileSync("docs/CODE_MAP.md", "utf8");
const listedPaths = [...codeMap.matchAll(/^- `([^`]+)`/gm)].map((match) => {
  return match[1] ?? "";
});

const isSourceFile = (name: string) => /\.tsx?$/.test(name);

const listSourceFiles = (folder: string) => {
  const entries = readdirSync(folder, { recursive: true, encoding: "utf8" });
  return entries
    .filter(isSourceFile)
    .map((entry) => path.posix.join(folder, entry.split(path.sep).join("/")));
};

const sourceFiles = [
  ...sourceFolders.flatMap(listSourceFiles),
  "instrumentation.ts",
];

describe("CODE_MAP.md", () => {
  it("lists every source file", () => {
    const missing = sourceFiles.filter((file) => !listedPaths.includes(file));
    expect(missing).toEqual([]);
  });

  it("lists only files that exist", () => {
    const stale = listedPaths.filter((file) => !existsSync(file));
    expect(stale).toEqual([]);
  });
});
