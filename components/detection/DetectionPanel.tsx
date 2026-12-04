import type { FC } from "react";
import type { DetectionValues } from "@/lib/detect/defaultDetectionValues";
import type { FrameRange } from "@/lib/detect/toFrameRegions";

import describeDetectionResult from "@/lib/detect/describeDetectionResult";
import detectionFields from "@/lib/detect/detectionFields";

import SliderField from "@/components/ui/SliderField";

import PresetPicker from "./PresetPicker";

type DetectionPanelProps = {
  values: DetectionValues;
  onChange: (values: DetectionValues) => void;
  silences: readonly FrameRange[] | null;
  totalFrames: number;
  keptCount: number;
  removal: string;
  isCut: boolean;
};

const DetectionPanel: FC<DetectionPanelProps> = ({
  values,
  onChange,
  silences,
  totalFrames,
  keptCount,
  removal,
  isCut,
}) => (
  <div className="grid min-h-full w-full content-start gap-4">
    <h2 className="text-base font-semibold text-foreground">Detection</h2>
    <PresetPicker values={values} onApply={onChange} />
    {detectionFields.map(({ key, ...field }) => (
      <SliderField
        key={key}
        id={key}
        {...field}
        value={values[key]}
        onChange={(value) => onChange({ ...values, [key]: value })}
      />
    ))}
    <p aria-live="polite" className="text-sm text-foreground">
      {describeDetectionResult(silences, totalFrames)}
      {keptCount > 0 && ` · ${keptCount} kept`}
    </p>
    <p aria-live="polite" className="text-sm text-muted-foreground">
      {removal}
    </p>
    {isCut && (
      <p className="text-xs text-muted-foreground">
        Changing these starts over from the detected silences. Undo brings the
        cut back.
      </p>
    )}
  </div>
);

export default DetectionPanel;
