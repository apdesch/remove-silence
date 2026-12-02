import { spawnSync } from "node:child_process";

const runQuietly = (command: string, args: readonly string[]) => {
  const result = spawnSync(command, args, { encoding: "utf8" });
  return result.status === 0 ? result.stdout : null;
};

export default runQuietly;
