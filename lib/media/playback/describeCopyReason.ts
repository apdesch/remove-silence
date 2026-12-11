import type { UploadedMedia } from "@/lib/media/uploadMedia";

import describeVideoCodec from "./describeVideoCodec";
import startsApart from "./startsApart";

const noLengthReason = "This video’s length is missing.";
const apartReason = "This video’s sound and picture start at different times.";

// Why the file plays from a copy, for the loading notice and the viewer.
const describeCopyReason = ({ info }: UploadedMedia) => {
  if (startsApart(info)) return apartReason;
  if (!info.video) return null;
  if (!info.storesLength) return noLengthReason;
  return `This browser can’t play ${describeVideoCodec(info.video)} video.`;
};

export default describeCopyReason;
