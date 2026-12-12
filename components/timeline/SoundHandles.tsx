import type { FC } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { SoundEdgeMove } from "@/lib/timeline/edits/moveSoundEdge";
import type { RegionEdge } from "@/lib/timeline/trimRegion";

import formatTimelineFrame from "@/lib/format/formatTimelineFrame";

import TrimHandle from "./TrimHandle";

type SoundHandlesProps = {
  sound: FrameRange;
  shown: FrameRange;
  index: number;
  totalFrames: number;
  timebase: PlaybackTimebase;
  draggingEdge: RegionEdge | null;
  onTrimPreview: (request: SoundEdgeMove, isSnapOff: boolean) => void;
  onTrimRelease: () => void;
  onTrim: (request: SoundEdgeMove) => void;
};

// Above the silences beside the sound, so its handles win at a shared
// edge; only the handles take the pointer.
const boxClassName = "@container pointer-events-none absolute top-[32px] bottom-0 z-20 [&>*]:pointer-events-auto";

// The selected sound's trim handles. Each moves the silence beside it:
// out shrinks that silence, in grows it (moveSoundEdge).
const SoundHandles: FC<SoundHandlesProps> = ({
  sound,
  shown,
  index,
  totalFrames,
  timebase,
  draggingEdge,
  onTrimPreview,
  onTrimRelease,
  onTrim,
}) => {
  const left = (shown.start / totalFrames) * 100;
  const width = ((shown.end - shown.start) / totalFrames) * 100;
  const handleFor = (edge: RegionEdge) => {
    const frame = shown[edge];
    return (
      <TrimHandle
        edge={edge}
        frame={frame}
        label={`Trim the ${edge} of sound ${index + 1}`}
        timecode={formatTimelineFrame(frame, timebase)}
        isDragging={draggingEdge === edge}
        onDrag={(fraction, isSnapOff) => {
          const moved = { ...sound, edge, frame: fraction * totalFrames };
          onTrimPreview(moved, isSnapOff);
        }}
        onRelease={onTrimRelease}
        onStep={(frames) => onTrim({ ...sound, edge, frame: frame + frames })}
      />
    );
  };
  return (
    <div
      data-keeps-selection
      className={boxClassName}
      style={{ left: `${left}%`, width: `${width}%` }}
    >
      {handleFor("start")}
      {handleFor("end")}
    </div>
  );
};

export default SoundHandles;
