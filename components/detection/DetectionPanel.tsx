import type { FC } from "react";
import SliderField from "@/components/ui/SliderField";
import type { StepRange } from "@/lib/clampToStep";
import type {
  DetectionField,
  DetectionValues,
} from "@/lib/detect/defaultDetectionValues";
import describeDetectionResult from "@/lib/detect/describeDetectionResult";
import type { FrameRange } from "@/lib/detect/toFrameRegions";

type DetectionPanelProps = {
  values: DetectionValues;
  onChange: (values: DetectionValues) => void;
  silences: readonly FrameRange[] | null;
  totalFrames: number;
  keptCount: number;
  removal: string;
  isCut: boolean;
};

type FieldConfig = StepRange & {
  key: DetectionField;
  label: string;
  unit: string;
  hint: string;
};

const fields: readonly FieldConfig[] = [
  {
    key: "thresholdDb",
    label: "Threshold",
    unit: "dB",
    minimum: -80,
    maximum: 0,
    step: 0.5,
    hint: "Quieter than this counts as silence.",
  },
  {
    key: "preHeadFrames",
    label: "Pre head",
    unit: "fr",
    minimum: 0,
    maximum: 48,
    step: 1,
    hint: "Kept before speech starts.",
  },
  {
    key: "postTailFrames",
    label: "Post tail",
    unit: "fr",
    minimum: 0,
    maximum: 48,
    step: 1,
    hint: "Kept after speech ends.",
  },
  {
    key: "minimumFrames",
    label: "Minimum to strip",
    unit: "fr",
    minimum: 1,
    maximum: 240,
    step: 1,
    hint: "Shorter pauses are left alone.",
  },
];

const DetectionPanel: FC<DetectionPanelProps> = ({
  values,
  onChange,
  silences,
  totalFrames,
  keptCount,
  removal,
  isCut,
}) => (
  <div className="grid w-full content-start gap-4 self-stretch">
    <h2 className="text-sm font-semibold text-foreground">Detection</h2>
    {fields.map(({ key, ...field }) => (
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
