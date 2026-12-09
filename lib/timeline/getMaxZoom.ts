const maxPixelsPerFrame = 24;
// Firefox stops scrolling an element wider than about 17.9 million px, so
// a long file's timeline stops short of that (#154).
const maxTimelineWidth = 16_000_000;

const getMaxZoom = (totalFrames: number, viewportWidth: number) => {
  if (!(viewportWidth > 0)) return 1;
  const width = Math.min(totalFrames * maxPixelsPerFrame, maxTimelineWidth);
  return Math.max(1, width / viewportWidth);
};

export default getMaxZoom;
