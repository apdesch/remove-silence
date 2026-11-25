// A range reply's Content-Range ends with the whole file's size in bytes,
// four for each stereo sample.
const readTotalSamples = (contentRange: string | null) => {
  const bytes = Number(/\/(\d+)$/.exec(contentRange ?? "")?.[1]);
  return Number.isSafeInteger(bytes) ? Math.floor(bytes / 4) : null;
};

export default readTotalSamples;
