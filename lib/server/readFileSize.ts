import { stat } from "node:fs/promises";

const readFileSize = async (path: string) => {
  const details = await stat(path).catch(() => null);
  return details?.isFile() ? details.size : null;
};

export default readFileSize;
