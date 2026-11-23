const maxLength = 255;
const fallbackName = "untitled";
const dotNames = new Set([".", ".."]);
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
  const truncated = cleaned.slice(0, maxLength);
  const isUsable = truncated.length > 0 && !dotNames.has(truncated);
  if (!isUsable) return fallbackName;
  return truncated;
};

export default sanitizeFileName;
