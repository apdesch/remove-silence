import type { FC } from "react";
import type { DetectionValues } from "@/lib/detect/defaultDetectionValues";
import type { FrameRange } from "@/lib/detect/toFrameRegions";

import describeDetectionResult from "@/lib/detect/describeDetectionResult";
import detectionFields from "@/lib/detect/detectionFields";

import SliderField from "@/components/ui/SliderField";

import FadeAudioToggle from "./FadeAudioToggle";
import PresetPicker from "./PresetPicker";

type DetectionPanelProps = {
  values: DetectionValues;
  onChange: (values: DetectionValues) => void;
  silences: readonly FrameRange[] | null;
  totalFrames: number;
  removal: string;
  isCut: boolean;
};

const DetectionPanel: FC<DetectionPanelProps> = ({
  values,
  onChange,
  silences,
  totalFrames,
  removal,
  isCut,
}) => (
  <div className="grid min-h-full w-full content-start gap-4">
    <h2 className="text-base font-semibold text-foreground">Detection</h2>
    <PresetPicker values={values} onApply={onChange} />
    {detectionFields.map(({ key, ...field }) => (
      // On wide screens the timeline stops just below the threshold field, so
      // the main detection control always stays in view (useStageLimit).
      <div key={key} data-stage-limit={key === "thresholdDb" || undefined}>
        <SliderField
          id={key}
          {...field}
          value={values[key]}
          onChange={(value) => onChange({ ...values, [key]: value })}
        />
      </div>
    ))}
    <FadeAudioToggle />
    {/* A rule ends the settings, so the result reads as its own block. */}
    <div className="grid gap-1 border-t border-border pt-4">
      <p aria-live="polite" className="text-sm text-foreground">
        {describeDetectionResult(silences, totalFrames)}
      </p>
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {removal}
      </p>
      {isCut && (
        <p className="text-xs text-muted-foreground">
          Changing these starts over from the detected silences. Undo brings
          the cut back.
        </p>
      )}
    </div>
  </div>
);

export default DetectionPanel;
