const MAX_LENGTH = 255;
const FALLBACK_NAME = "untitled";
const DOT_NAMES = new Set([".", ".."]);
const controlCharacters = /[\u0000-\u001f\u007f]/g;

const decodeSafely = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

const sanitizeFileName = (raw: string | null) => {
  const baseName = decodeSafely(raw ?? "").split(/[\\/]/).at(-1) ?? "";
  const cleaned = baseName.replace(controlCharacters, "").trim();
  const truncated = cleaned.slice(0, MAX_LENGTH);
  const isUsable = truncated.length > 0 && !DOT_NAMES.has(truncated);
  if (!isUsable) return FALLBACK_NAME;
  return truncated;
};

export default sanitizeFileName;
