// A font string a canvas accepts: a size in device pixels and a real
// family name, with monospace as the fallback. Canvas silently ignores a
// font it can't parse, such as one holding var(), so a bad value never
// errors; it just draws tiny text.
const toCanvasFont = (devicePixels: number, family: string) => {
  const isUsable = family !== "" && !family.includes("var(");
  return `${devicePixels}px ${isUsable ? family : "monospace"}, monospace`;
};

export default toCanvasFont;
