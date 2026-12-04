import { execFileSync } from "node:child_process";

const runGh = (args: readonly string[]) => {
  return execFileSync("gh", [...args], { encoding: "utf8" }).trim();
};

export default runGh;
