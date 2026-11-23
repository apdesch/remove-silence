import { tmpdir } from "node:os";
import { join } from "node:path";

const resolveMediaRoot = (
  override: string | undefined,
  userId: number | undefined,
) => {
  if (override) return override;
  const suffix = userId === undefined ? "" : `-${userId}`;
  return join(tmpdir(), `remove-silence${suffix}`);
};

export default resolveMediaRoot;
