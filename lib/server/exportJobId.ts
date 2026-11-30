import isMediaId from "./isMediaId";

// Export ids are UUIDs, made like media ids; null for anything else, so a
// request can't name another job or a path.
const exportJobId = (exportId: string) => {
  return isMediaId(exportId) ? `export:${exportId}` : null;
};

export default exportJobId;
