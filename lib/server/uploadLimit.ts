const DEFAULT_MAX_UPLOAD_BYTES = 64 * 1024 ** 3;

const readUploadLimit = (environmentValue = process.env.MAX_UPLOAD_BYTES) => {
  const parsed = Number(environmentValue);
  const isValid = Number.isSafeInteger(parsed) && parsed > 0;
  if (!isValid) return DEFAULT_MAX_UPLOAD_BYTES;
  return parsed;
};

export default readUploadLimit;
