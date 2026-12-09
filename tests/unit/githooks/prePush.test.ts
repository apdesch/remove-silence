import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const zeros = "0".repeat(40);
const unknown = "a".repeat(40);
const hook = path.resolve(".githooks/pre-push");
const scratch = mkdtempSync(path.join(tmpdir(), "pre-push-test-"));
const fakeBin = path.join(scratch, "bin");
const repo = path.join(scratch, "repo");

// A stand-in pnpm that records the verify ran and fails it, so a test can see
// whether the hook called it without running the real checks.
execFileSync("mkdir", ["-p", fakeBin, repo]);

writeFileSync(
  path.join(fakeBin, "pnpm"),
  "#!/bin/sh\necho VERIFY_RAN\nexit 1\n",
);

chmodSync(path.join(fakeBin, "pnpm"), 0o755);

// A throwaway repository with one commit, so the hook's records never touch
// this project's.
const git = (...args: string[]) => {
  const output = execFileSync("git", ["-C", repo, ...args], {
    encoding: "utf8",
  });
  return output.trim();
};

git("init", "-q");
writeFileSync(path.join(repo, "file.txt"), "one\n");
git("add", "file.txt");
git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "one");
const commit = git("rev-parse", "HEAD");

const recordVerified = (tree: string) => {
  const gitDirectory = git("rev-parse", "--absolute-git-dir");
  writeFileSync(path.join(gitDirectory, "verified-tree"), tree);
};

const runHook = (refLines: string) => {
  return spawnSync("sh", [hook, "origin", "url"], {
    cwd: repo,
    input: refLines,
    encoding: "utf8",
    env: { ...process.env, PATH: `${fakeBin}:${process.env.PATH}` },
  });
};

const branchPush = (object: string) => {
  return `refs/heads/topic ${object} refs/heads/topic ${zeros}\n`;
};

describe("pre-push hook", () => {
  afterAll(() => rmSync(scratch, { recursive: true, force: true }));

  it("skips the verify when a push only deletes branches", () => {
    const result = runHook(
      `(delete) ${zeros} refs/heads/old ${unknown}\n` +
        `(delete) ${zeros} refs/heads/older ${unknown}\n`,
    );
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("nothing new to verify");
    expect(result.stdout).not.toContain("VERIFY_RAN");
  });

  it("skips the verify when a push only sends a tag", () => {
    const tag = "refs/tags/v1.2.0";
    const result = runHook(`${tag} ${commit} ${tag} ${zeros}\n`);
    expect(result.status).toBe(0);
    expect(result.stdout).not.toContain("VERIFY_RAN");
  });

  it("skips the verify when the pushed tree already passed", () => {
    recordVerified(git("rev-parse", "HEAD^{tree}"));
    const result = runHook(branchPush(commit));
    expect(result.status).toBe(0);
    expect(result.stdout).not.toContain("VERIFY_RAN");
  });

  it("runs the verify when the pushed tree hasn't passed", () => {
    recordVerified("b".repeat(40));
    const result = runHook(branchPush(commit));
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("VERIFY_RAN");
  });

  it("runs the verify when a push mixes a deletion and new commits", () => {
    const result = runHook(
      `(delete) ${zeros} refs/heads/old ${unknown}\n` + branchPush(unknown),
    );
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("VERIFY_RAN");
  });
});
