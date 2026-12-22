import { rm } from "node:fs/promises";

import getMediaPaths from "./getMediaPaths";

// A file still being written into the folder would fail the last step, so
// it tries again.
const removal = {
  recursive: true,
  force: true,
  maxRetries: 5,
  retryDelay: 50,
};

const removeMedia = async (id: string) => {
  const paths = getMediaPaths(id);
  if (!paths) return;
  await rm(paths.directory, removal);
};

export default removeMedia;
