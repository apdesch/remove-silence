const defaultMaxUploadBytes = 64 * 1024 ** 3;

const readUploadLimit = (environmentValue = process.env.MAX_UPLOAD_BYTES) => {
  const parsed = Number(environmentValue);
  const isValid = Number.isSafeInteger(parsed) && parsed > 0;
  if (!isValid) return defaultMaxUploadBytes;
  return parsed;
};

export default readUploadLimit;
