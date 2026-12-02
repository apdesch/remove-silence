import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

type FrameSize = Readonly<{ width: number; height: number }>;

const rateNames = new Map([
  ["24000/1001", "2398"],
  ["24/1", "24"],
  ["25/1", "25"],
  ["30000/1001", "2997"],
  ["30/1", "30"],
  ["50/1", "50"],
  ["60000/1001", "5994"],
  ["60/1", "60"],
]);

const sizeNames = new Map([
  ["1280x720", "720p"],
  ["1920x1080", "1080p"],
  ["3840x2160", "3840x2160p"],
  ["4096x2160", "4096x2160p"],
]);

// Final Cut's own name for a project format (FFVideoFormat1080p2997), or
// null when the size or rate isn't one of its standard formats.
const findFormatName = (rate: FrameRate, size: FrameSize) => {
  const rateName = rateNames.get(`${rate.numerator}/${rate.denominator}`);
  const sizeName = sizeNames.get(`${size.width}x${size.height}`);
  if (!rateName || !sizeName) return null;
  return `FFVideoFormat${sizeName}${rateName}`;
};

export default findFormatName;
