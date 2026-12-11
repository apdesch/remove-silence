import type { UploadedMedia } from "@/lib/media/uploadMedia";

import startsApart from "./startsApart";

// True for a video no browser can be trusted to play as the app reads it:
// its sound and picture start apart, it stores no length (Safari can't
// seek it), or another audio track is marked to play first (Chrome plays
// that one).
const needsCopy = ({ info }: UploadedMedia) => {
  if (!info.video) return false;
  if (!info.audio.isDefaultTrack) return true;
  return !info.storesLength || startsApart(info);
};

export default needsCopy;
