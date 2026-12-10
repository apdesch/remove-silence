import type { FC, ReactNode, RefObject } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { UploadedAudio } from "@/lib/media/uploadMedia";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { SequenceMode } from "@/lib/timeline/buildSequence";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import type { Analysis } from "@/components/analysis/useAnalysis";

import TimelineTrack from "./TimelineTrack";

type TimelineProps = {
  mediaId: string;
  analysis: Analysis;
  silences: readonly FrameRange[] | null;
  regions: readonly Region[];
  cuts: readonly FrameRange[] | null;
  splits: readonly number[];
  sequenceMode: SequenceMode;
  onSequenceModeChange: (mode: SequenceMode) => void;
  timebase: PlaybackTimebase;
  totalFrames: number;
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  audio: UploadedAudio;
  onSeek: (seconds: number) => void;
  onEdit: (action: TimelineAction) => void;
  meter: ReactNode;
};

const failedMessage = "The waveform couldn’t be drawn for this file.";

// The track mounts once the audio is ready, so its scroll and zoom
// listeners attach to an element that exists.
const Timeline: FC<TimelineProps> = ({ analysis, ...track }) => {
  if (analysis.status === "loading") return <p>Reading audio…</p>;
  if (analysis.status === "failed") return <p>{failedMessage}</p>;
  return <TimelineTrack lanes={analysis.lanePeaks} {...track} />;
};

export default Timeline;
