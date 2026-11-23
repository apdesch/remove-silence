// Zooming stops once one frame is this many pixels wide.
const maxPixelsPerFrame = 24;

const getMaxZoom = (totalFrames: number, viewportWidth: number) => {
  if (!(viewportWidth > 0)) return 1;
  return Math.max(1, (totalFrames * maxPixelsPerFrame) / viewportWidth);
};

export default getMaxZoom;
