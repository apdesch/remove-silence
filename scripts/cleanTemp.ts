import { lstat, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const TEST_FOLDER = /^remove-silence(-(e2e|probe|root-test)-[\w-]+)?$/;

const isOurs = async (path: string) => {
  try {
    const entry = await lstat(path);
    const userId = process.getuid?.();
    return userId === undefined || entry.uid === userId;
  } catch {
    return false;
  }
};

const findTestFolders = async () => {
  const names = await readdir(tmpdir());
  const candidates = names.filter((name) => TEST_FOLDER.test(name));
  const owned = await Promise.all(candidates.map((name) => {
    return isOurs(join(tmpdir(), name));
  }));
  return candidates.filter((_, index) => owned[index]);
};

const cleanTemp = async () => {
  const folders = await findTestFolders();
  await Promise.all(folders.map((name) => {
    return rm(join(tmpdir(), name), {
      recursive: true,
      force: true
    });
  }));
  const summary = folders.length > 0 ? folders.join(", ") : "nothing to remove";
  console.log(`Removed test folders from ${tmpdir()}: ${summary}`);
};

if (import.meta.main) await cleanTemp();
