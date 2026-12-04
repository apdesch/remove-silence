import { rm } from "node:fs/promises";

import getMediaPaths from "./getMediaPaths";

const removeMedia = async (id: string) => {
  const paths = getMediaPaths(id);
  if (!paths) return;
  await rm(paths.directory, { recursive: true, force: true });
};

export default removeMedia;
