"use client";

import { useEffect, useState, type FC } from "react";
import useAnalysis from "@/components/analysis/useAnalysis";
import FileActions from "@/components/media/FileActions";
import DetectionBottomSheet from "@/components/detection/DetectionBottomSheet";
import DetectionPanel from "@/components/detection/DetectionPanel";
import DetectionSideSheet from "@/components/detection/DetectionSideSheet";
import VideoStage from "@/components/player/VideoStage";
import AppHeader from "@/components/shell/AppHeader";
import useScreenSize from "@/components/shell/useScreenSize";
import WorkspaceLayout from "@/components/shell/WorkspaceLayout";
import buildDetectionSettings from "@/lib/detect/buildDetectionSettings";
import defaultDetectionValues from "@/lib/detect/defaultDetectionValues";
import describeDetectionResult from "@/lib/detect/describeDetectionResult";
import type { UploadedMedia } from "@/lib/media/uploadMedia";
import getPlaybackTimebase from "@/lib/timecode/getPlaybackTimebase";

type MediaWorkspaceProps = {
  media: UploadedMedia;
  onOpenFile: (file: File) => void;
  onCloseFile: () => void;
};

// Everything for one open file: its analysis worker, the detection
// settings, and where the Detection panel lives for this screen size (a
// column on desktop, a side sheet on tablets, a bottom sheet on phones).
const MediaWorkspace: FC<MediaWorkspaceProps> = ({
  media,
  onOpenFile,
  onCloseFile,
}) => {
  const { analysis, ranges, detect } = useAnalysis(media.id);
  const [values, setValues] = useState(defaultDetectionValues);
  const screenSize = useScreenSize();
  const isReady = analysis.status === "ready";
  const { info } = media;
  const { rate } = getPlaybackTimebase(info);
  const totalFrames = Math.round(
    (info.durationSeconds * rate.numerator) / rate.denominator,
  );

  // Built inside the effect from stable inputs, so a new settings object
  // on each render can't retrigger detection.
  useEffect(() => {
    if (!isReady) return;
    const playbackRate = getPlaybackTimebase(info).rate;
    detect(buildDetectionSettings(values, playbackRate, info.durationSeconds));
  }, [isReady, values, info, detect]);

  const panel = (
    <DetectionPanel
      values={values}
      onChange={setValues}
      ranges={ranges}
      totalFrames={totalFrames}
      showHeading={screenSize === "desktop"}
    />
  );

  const summary = describeDetectionResult(ranges, totalFrames);
  const sideSheet = <DetectionSideSheet>{panel}</DetectionSideSheet>;

  return (
    <>
      <AppHeader
        fileName={media.fileName}
        fileActions={
          <FileActions onOpenFile={onOpenFile} onCloseFile={onCloseFile} />
        }
        actions={screenSize === "tablet" && sideSheet}
      />
      <WorkspaceLayout
        video={<VideoStage media={media} analysis={analysis} />}
        detection={screenSize === "desktop" ? panel : null}
        timeline="The timeline appears here."
      />
      {screenSize === "phone" && (
        <DetectionBottomSheet summary={summary}>
          {panel}
        </DetectionBottomSheet>
      )}
    </>
  );
};

export default MediaWorkspace;
