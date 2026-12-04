import { chmod, lstat, mkdir } from "node:fs/promises";

import mediaRoot from "./mediaRoot";

type RootStatus = "ready" | "unsafe";

const privateMode = 0o700;

const readEntry = async (path: string) => {
  try {
    return await lstat(path);
  } catch {
    return null;
  }
};

const isOwnedByUs = (ownerId: number) => {
  const userId = process.getuid?.();
  return userId === undefined || ownerId === userId;
};

const makePrivate = async (path: string, mode: number): Promise<RootStatus> => {
  const isOpenToOthers = (mode & 0o077) !== 0;
  if (isOpenToOthers) await chmod(path, privateMode);
  return "ready";
};

const checkExisting = async (path: string): Promise<RootStatus> => {
  const entry = await readEntry(path);
  if (!entry) return "unsafe";

  const isPlainFolder = entry.isDirectory() && !entry.isSymbolicLink();
  if (!isPlainFolder || !isOwnedByUs(entry.uid)) return "unsafe";

  return makePrivate(path, entry.mode);
};

const createPrivateFolder = async (path: string): Promise<RootStatus> => {
  try {
    await mkdir(path, { mode: privateMode });
    return "ready";
  } catch {
    return checkExisting(path);
  }
};

const ensureMediaRoot = async (path = mediaRoot): Promise<RootStatus> => {
  const entry = await readEntry(path);
  if (!entry) return createPrivateFolder(path);
  return checkExisting(path);
};

export default ensureMediaRoot;
