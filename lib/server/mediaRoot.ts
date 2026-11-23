import { chmod, lstat, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

type RootStatus = "ready" | "unsafe";

const PRIVATE_MODE = 0o700;

const resolveMediaRoot = (
  override: string | undefined,
  userId: number | undefined
) => {
  if (override) return override;
  const suffix = userId === undefined ? "" : `-${userId}`;
  return join(tmpdir(), `remove-silence${suffix}`);
};

const MEDIA_ROOT = resolveMediaRoot(process.env.MEDIA_ROOT, process.getuid?.());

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
  if (isOpenToOthers) await chmod(path, PRIVATE_MODE);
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
    await mkdir(path, { mode: PRIVATE_MODE });
    return "ready";
  } catch {
    return checkExisting(path);
  }
};

const ensureMediaRoot = async (path = MEDIA_ROOT): Promise<RootStatus> => {
  const entry = await readEntry(path);
  if (!entry) return createPrivateFolder(path);
  return checkExisting(path);
};

export { MEDIA_ROOT, ensureMediaRoot, resolveMediaRoot };
