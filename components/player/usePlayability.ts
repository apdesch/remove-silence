import { useEffect, useState } from "react";

import type { UploadedMedia } from "@/lib/media/uploadMedia";

import startsApart from "@/lib/media/playback/startsApart";

import canBrowserPlay from "./canBrowserPlay";

type Playability = "checking" | "playable" | "unplayable";

type PlayabilityCheck = Readonly<{
  playability: Playability;
  markUnplayable: () => void;
}>;

// The answer before playback, from the probe; the element can still
// overrule it (markUnplayable), since a browser may claim a codec and then
// show no picture. A file whose sound and picture start apart plays from a
// copy everywhere, as if unplayable.
const usePlayability = (media: UploadedMedia | null): PlayabilityCheck => {
  const video = media?.info.video ?? null;
  const isApart = media !== null && startsApart(media.info);
  const [checked, setChecked] = useState<Playability>("checking");
  const [isOverruled, setIsOverruled] = useState(false);
  useEffect(() => {
    if (!video) return;
    let isCurrent = true;
    void canBrowserPlay(video).then((canPlay) => {
      if (isCurrent) setChecked(canPlay ? "playable" : "unplayable");
    });
    return () => {
      isCurrent = false;
    };
  }, [video]);
  const markUnplayable = () => setIsOverruled(true);
  const isUnplayable = isOverruled || isApart;
  if (isUnplayable) return { playability: "unplayable", markUnplayable };
  if (!video) return { playability: "playable", markUnplayable };
  return { playability: checked, markUnplayable };
};

export type { Playability };
export default usePlayability;
