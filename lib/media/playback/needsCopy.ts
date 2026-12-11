import type { UploadedMedia } from "@/lib/media/uploadMedia";

import startsApart from "./startsApart";

// True for a video no browser can be trusted to play in step: its sound
// and picture start apart, or it stores no length (Safari can't seek it).
const needsCopy = ({ info }: UploadedMedia) => {
  if (!info.video) return false;
  return !info.storesLength || startsApart(info);
};

export default needsCopy;
