import { useEffect, useRef } from "react";

import type { DetectionValues } from "@/lib/detect/defaultDetectionValues";
import type { DetectionSettings } from "@/lib/detect/detectSilence";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { UploadedMedia } from "@/lib/media/uploadMedia";
import type { Ranges } from "@/components/analysis/useAnalysis";

import buildDetectionSettings from "@/lib/detect/buildDetectionSettings";
import getPlaybackTimebase from "@/lib/timecode/getPlaybackTimebase";

type DetectionRuns = {
  isReady: boolean;
  needsDetection: boolean;
  values: DetectionValues;
  media: UploadedMedia;
  ranges: Ranges;
  detect: (settings: DetectionSettings) => void;
  record: (ranges: readonly FrameRange[], values: DetectionValues) => void;
};

// Asks the worker to detect whenever the settings differ from the ones the
// regions came from, and records each reply with the settings it answers.
// The worker drops stale replies, so a reply always answers the latest
// request.
const useDetectionRuns = (runs: DetectionRuns) => {
  const { isReady, needsDetection, values, media } = runs;
  const { ranges, detect, record } = runs;
  const requested = useRef<DetectionValues | null>(null);
  const recorded = useRef<Ranges>(null);

  useEffect(() => {
    if (!isReady || !needsDetection) return;
    requested.current = values;
    const { rate } = getPlaybackTimebase(media.info);
    detect(buildDetectionSettings(values, rate, media.info.durationSeconds));
  }, [isReady, needsDetection, values, media, detect]);

  useEffect(() => {
    const isNew = ranges !== null && ranges !== recorded.current;
    if (!isNew || !requested.current) return;
    recorded.current = ranges;
    record(ranges, requested.current);
  }, [ranges, record]);
};

export default useDetectionRuns;
