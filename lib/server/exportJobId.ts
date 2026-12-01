import isMediaId from "./isMediaId";

// Export ids are UUIDs, made like media ids, and the job id starts with
// its upload's id (see copyJobId). Null unless both are ids, so a request
// can't name another upload's job or a path.
const exportJobId = (mediaId: string, exportId: string) => {
  const isValid = isMediaId(mediaId) && isMediaId(exportId);
  return isValid ? `${mediaId}:export:${exportId}` : null;
};

export default exportJobId;
