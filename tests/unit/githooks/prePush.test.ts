import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const zeros = "0".repeat(40);
const commit = "a".repeat(40);
const fakeBin = mkdtempSync(path.join(tmpdir(), "pre-push-test-"));

// A stand-in pnpm that records the verify ran and fails it, so a test can see
// whether the hook called it without running the real checks.
writeFileSync(
  path.join(fakeBin, "pnpm"),
  "#!/bin/sh\necho VERIFY_RAN\nexit 1\n",
);
chmodSync(path.join(fakeBin, "pnpm"), 0o755);

const runHook = (refLines: string) => {
  return spawnSync("sh", [".githooks/pre-push", "origin", "url"], {
    input: refLines,
    encoding: "utf8",
    env: { ...process.env, PATH: `${fakeBin}:${process.env.PATH}` },
  });
};

describe("pre-push hook", () => {
  afterAll(() => rmSync(fakeBin, { recursive: true, force: true }));

  it("skips the verify when a push only deletes branches", () => {
    const result = runHook(
      `(delete) ${zeros} refs/heads/old ${commit}\n` +
        `(delete) ${zeros} refs/heads/older ${commit}\n`,
    );
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("only deleting branches");
    expect(result.stdout).not.toContain("VERIFY_RAN");
  });

  it("runs the verify when a push sends commits", () => {
    const result = runHook(
      `(delete) ${zeros} refs/heads/old ${commit}\n` +
        `refs/heads/topic ${commit} refs/heads/topic ${zeros}\n`,
    );
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("VERIFY_RAN");
  });
});
