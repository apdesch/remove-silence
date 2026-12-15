import type { NleClip, NleCrossfade, NleTimeline } from "./toNleTimeline";

import framesToTimecode from "@/lib/timecode/framesToTimecode";
import timecodeToFrames from "@/lib/timecode/timecodeToFrames";

type OtioTime = Readonly<{
  OTIO_SCHEMA: string;
  rate: number;
  value: number;
}>;

type OtioRange = Readonly<{
  OTIO_SCHEMA: string;
  start_time: OtioTime;
  duration: OtioTime;
}>;

// OTIO counts time in frames at a float rate: 30000 / 1001 for 29.97.
const toTime = (timeline: NleTimeline, frames: number): OtioTime => {
  const { numerator, denominator } = timeline.rate;
  return {
    OTIO_SCHEMA: "RationalTime.1",
    rate: numerator / denominator,
    value: frames,
  };
};

const toRange = (
  timeline: NleTimeline,
  start: number,
  frames: number,
): OtioRange => ({
  OTIO_SCHEMA: "TimeRange.1",
  start_time: toTime(timeline, start),
  duration: toTime(timeline, frames),
});

// The browser never sees the file's folder, so the path is relative:
// saved beside the original, the timeline links on import. The name isn't
// percent-encoded: Resolve looks for the encoded name on disk.
const toMediaReference = (timeline: NleTimeline) => ({
  OTIO_SCHEMA: "ExternalReference.1",
  target_url: timeline.fileName,
  available_range: toRange(
    timeline,
    timeline.startFrame,
    timeline.sourceFrames,
  ),
  metadata: {},
});

const toClip = (timeline: NleTimeline, clip: NleClip) => ({
  OTIO_SCHEMA: "Clip.1",
  name: timeline.name,
  source_range: toRange(
    timeline,
    timeline.startFrame + clip.sourceIn,
    clip.sourceOut - clip.sourceIn,
  ),
  media_reference: toMediaReference(timeline),
  effects: [],
  markers: [],
  metadata: {},
});

// Avid rejects a crossfade whose metadata doesn't name its AAF effect
// (#257): this is the standard mono audio dissolve, by its id.
const audioDissolve = {
  Name: "Audio Dissolve",
  Description: "Audio Dissolve",
  Identification: "0c3bea41-fc05-11d2-8a29-0050040ef7d2",
  DataDefinition: { Name: "Sound" },
  IsTimeWarp: false,
  Bypass: 1,
  NumberInputs: 2,
  OperationCategory: "OperationCategory_Effect",
};

// The cut sits in the middle of the fade, which runs from 0 to 1.
const toAafMetadata = (crossfade: NleCrossfade) => ({
  CutPoint: crossfade.frames / 2,
  PointList: [
    { Time: "0/1", Value: "0/1" },
    { Time: "1/1", Value: "1/1" },
  ],
  OperationGroup: { Operation: audioDissolve },
});

// Written as Resolve writes its own crossfade (#135): constant gain,
// reaching half its length into the removed media on each side, with the
// clips' ranges unchanged.
const toTransition = (timeline: NleTimeline, crossfade: NleCrossfade) => ({
  OTIO_SCHEMA: "Transition.1",
  name: "Cross Fade 0 dB",
  transition_type: "SMPTE_Dissolve",
  in_offset: toTime(timeline, crossfade.frames / 2),
  out_offset: toTime(timeline, crossfade.frames / 2),
  metadata: { AAF: toAafMetadata(crossfade) },
});

const findCrossfade = (timeline: NleTimeline, clip: NleClip) => {
  return timeline.crossfades.find((fade) => {
    return fade.start + fade.frames / 2 === clip.recordIn;
  });
};

// A track has no positions, only order, and the clips sit back to back.
// Crossfades go on the sound only, so the picture keeps its cuts.
const toItems = (timeline: NleTimeline, kind: string) => {
  return timeline.clips.flatMap((clip) => {
    const crossfade = kind === "Audio" && findCrossfade(timeline, clip);
    const fades = crossfade ? [toTransition(timeline, crossfade)] : [];
    return [...fades, toClip(timeline, clip)];
  });
};

const toTrack = (timeline: NleTimeline, kind: string, name: string) => ({
  OTIO_SCHEMA: "Track.1",
  name,
  kind,
  children: toItems(timeline, kind),
  effects: [],
  markers: [],
  metadata: {},
});

// OpenTimelineIO can't say drop-frame, so Resolve reads the start as
// non-drop: frame 107,892 shows 00:59:56:12, not 01:00:00;00. This is the
// frame it reads as the file's own start.
const toStartFrame = ({ startFrame, rate, isDropFrame }: NleTimeline) => {
  const options = { dropFrame: isDropFrame };
  const start = framesToTimecode(startFrame, rate, options) ?? "";
  return timecodeToFrames(start.replace(";", ":"), rate) ?? startFrame;
};

// OpenTimelineIO (the Academy Software Foundation's open JSON format),
// for Resolve, Avid and other editors: a video track (for video files)
// and an audio track, starting at the file's own timecode.
const writeOtio = (timeline: NleTimeline) => {
  const video = timeline.video ? [toTrack(timeline, "Video", "V1")] : [];
  const tracks = [...video, toTrack(timeline, "Audio", "A1")];
  const otio = {
    OTIO_SCHEMA: "Timeline.1",
    name: `${timeline.name}-cut`,
    global_start_time: toTime(timeline, toStartFrame(timeline)),
    tracks: {
      OTIO_SCHEMA: "Stack.1",
      name: "tracks",
      children: tracks,
      effects: [],
      markers: [],
      metadata: {},
    },
    metadata: {},
  };
  return `${JSON.stringify(otio, null, 2)}\n`;
};

export default writeOtio;
