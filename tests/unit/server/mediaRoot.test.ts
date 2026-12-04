import { mkdir, rm, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import ensureMediaRoot from "@/lib/server/ensureMediaRoot";
import resolveMediaRoot from "@/lib/server/resolveMediaRoot";

const sandbox = join(tmpdir(), `remove-silence-root-test-${process.pid}`);
const pathTo = (name: string) => join(sandbox, name);

const modeOf = async (path: string) => (await stat(path)).mode & 0o777;

beforeAll(async () => {
  await mkdir(sandbox, { recursive: true });
});

afterAll(async () => {
  await rm(sandbox, { recursive: true, force: true });
});

describe("resolveMediaRoot", () => {
  it("uses mediaRoot when it is set", () => {
    expect(resolveMediaRoot("/custom/media", 1000)).toBe("/custom/media");
  });

  it("names the folder after the user so accounts never share it", () => {
    const root = resolveMediaRoot(undefined, 1000);
    expect(root).toBe(join(tmpdir(), "remove-silence-1000"));
  });

  it("uses a plain name where user ids don't exist", () => {
    const root = resolveMediaRoot(undefined, undefined);
    expect(root).toBe(join(tmpdir(), "remove-silence"));
  });
});

describe("ensureMediaRoot", () => {
  it("creates a missing folder that only this user can open", async () => {
    const path = pathTo("missing");
    expect(await ensureMediaRoot(path)).toBe("ready");
    expect(await modeOf(path)).toBe(0o700);
  });

  it("copes with several uploads creating the folder at once", async () => {
    const path = pathTo("raced");
    const attempts = Array.from({ length: 8 }, () => ensureMediaRoot(path));
    const results = await Promise.all(attempts);
    expect(results).toEqual(Array.from({ length: 8 }, () => "ready"));
  });

  it("tightens a folder that others can read", async () => {
    const path = pathTo("open");
    await mkdir(path, { mode: 0o755 });
    expect(await ensureMediaRoot(path)).toBe("ready");
    expect(await modeOf(path)).toBe(0o700);
  });

  it("refuses a symlink, even to a private folder", async () => {
    const target = pathTo("real");
    const link = pathTo("link");
    await mkdir(target, { mode: 0o700 });
    await symlink(target, link);
    expect(await ensureMediaRoot(link)).toBe("unsafe");
  });

  it("refuses a file in place of the folder", async () => {
    const path = pathTo("not-a-folder");
    await writeFile(path, "x");
    expect(await ensureMediaRoot(path)).toBe("unsafe");
  });
});
