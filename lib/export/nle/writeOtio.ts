import type { NleClip, NleTimeline } from "./toNleTimeline";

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

const toGap = (timeline: NleTimeline, frames: number) => ({
  OTIO_SCHEMA: "Gap.1",
  name: "",
  source_range: toRange(timeline, 0, frames),
  effects: [],
  markers: [],
  metadata: {},
});

const recordEnd = (clip: NleClip) => {
  return clip.recordIn + clip.sourceOut - clip.sourceIn;
};

// A track has no positions, only order: with gaps, a Gap fills each
// stretch before a clip.
const toItems = (timeline: NleTimeline) => {
  return timeline.clips.flatMap((clip, index) => {
    const previous = timeline.clips[index - 1];
    const at = previous ? recordEnd(previous) : 0;
    const gapFrames = clip.recordIn - at;
    const gaps = gapFrames > 0 ? [toGap(timeline, gapFrames)] : [];
    return [...gaps, toClip(timeline, clip)];
  });
};

const toTrack = (timeline: NleTimeline, kind: string, name: string) => ({
  OTIO_SCHEMA: "Track.1",
  name,
  kind,
  children: toItems(timeline),
  effects: [],
  markers: [],
  metadata: {},
});

// OpenTimelineIO (the Academy Software Foundation's open JSON format,
// read by Resolve and recent Premiere): a video track (for video files)
// and an audio track, starting at the file's own timecode.
const writeOtio = (
  timeline: NleTimeline,
  startFrame = timeline.startFrame,
) => {
  const video = timeline.video ? [toTrack(timeline, "Video", "V1")] : [];
  const tracks = [...video, toTrack(timeline, "Audio", "A1")];
  const otio = {
    OTIO_SCHEMA: "Timeline.1",
    name: `${timeline.name}-cut`,
    global_start_time: toTime(timeline, startFrame),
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
