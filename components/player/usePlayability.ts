import { useEffect, useState } from "react";

import type { UploadedVideo } from "@/lib/media/uploadMedia";

import canBrowserPlay from "./canBrowserPlay";

type Playability = "checking" | "playable" | "unplayable";

type PlayabilityCheck = Readonly<{
  playability: Playability;
  markUnplayable: () => void;
}>;

// The answer before playback, from the probe; the element can still
// overrule it (markUnplayable), since a browser may claim a codec and then
// show no picture.
const usePlayability = (video: UploadedVideo | null): PlayabilityCheck => {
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
  if (isOverruled) return { playability: "unplayable", markUnplayable };
  if (!video) return { playability: "playable", markUnplayable };
  return { playability: checked, markUnplayable };
};

export type { Playability };
export default usePlayability;
