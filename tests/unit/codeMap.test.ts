import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sourceFolders = [
  "app",
  "components",
  "lib",
  "workers",
  "scripts",
  "lint",
];

const codeMap = readFileSync("docs/CODE_MAP.md", "utf8");

const listedPaths = [...codeMap.matchAll(/^- `([^`]+)`/gm)].map((match) => {
  return match[1] ?? "";
});

const isSourceFile = (name: string) => /\.tsx?$/.test(name);

// Files git tracks or has staged, so another change's new, unstaged files
// never block a commit; an unstaged deletion no longer counts either.
const listTrackedFiles = (paths: string[]) => {
  const output = execFileSync("git", ["ls-files", "--cached", "--", ...paths], {
    encoding: "utf8",
  });
  return output.split("\n").filter((file) => file !== "" && existsSync(file));
};

const sourceFiles = listTrackedFiles([
  ...sourceFolders,
  "instrumentation.ts",
]).filter(isSourceFile);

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
