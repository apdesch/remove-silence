import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import mediaRoot from "./mediaRoot";
import ensureMediaRoot from "./ensureMediaRoot";

const createMediaId = async () => {
  if (await ensureMediaRoot() === "unsafe") return null;
  const id = randomUUID();
  await mkdir(join(mediaRoot, id), { mode: 0o700 });
  return id;
};

export default createMediaId;
