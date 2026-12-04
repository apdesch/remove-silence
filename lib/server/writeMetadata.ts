import { writeFile } from "node:fs/promises";

import getMediaPaths from "./getMediaPaths";

const writeMetadata = async (id: string, metadata: unknown) => {
  const paths = getMediaPaths(id);
  if (!paths) return;
  await writeFile(paths.metadata, JSON.stringify(metadata), { mode: 0o600 });
};

export default writeMetadata;
