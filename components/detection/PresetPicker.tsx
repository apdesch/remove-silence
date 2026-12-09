import { Trash2 } from "lucide-react";
import { useState } from "react";

import type { FC } from "react";
import type { DetectionValues } from "@/lib/detect/defaultDetectionValues";
import type { DetectionPreset } from "@/lib/presets/parseDetectionPresets";

import defaultDetectionValues from "@/lib/detect/defaultDetectionValues";
import decideSaveName from "@/lib/presets/decideSaveName";
import findMatchingPreset from "@/lib/presets/findMatchingPreset";

import IconButton from "@/components/ui/IconButton";
import InlineAlert from "@/components/ui/InlineAlert";

import PresetNameField from "./PresetNameField";
import useDetectionPresets from "./useDetectionPresets";

type PresetPickerProps = {
  values: DetectionValues;
  onApply: (values: DetectionValues) => void;
};

type Prompt =
  | { kind: "none" }
  | { kind: "naming" }
  | { kind: "replace"; name: string }
  | { kind: "full" }
  | { kind: "delete"; name: string };

const none: Prompt = { kind: "none" };

const defaultPreset: DetectionPreset = {
  name: "Default",
  values: defaultDetectionValues,
};

const customValue = "custom";

const selectClassName = "h-8 min-w-0 flex-1 rounded-md border border-border bg-background px-2 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11";
const saveAsClassName = "h-8 shrink-0 rounded-md border border-border px-3 text-sm text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11";

// Save and recall the detection settings (DESIGN_SPEC "Detection
// presets"): the select applies a preset, Save as names the current
// settings, and replacing or deleting asks in place.
const PresetPicker: FC<PresetPickerProps> = ({ values, onApply }) => {
  const { presets, save, remove } = useDetectionPresets();
  const [prompt, setPrompt] = useState<Prompt>(none);
  const all = [defaultPreset, ...presets];
  const match = findMatchingPreset(all, values);
  const isSaved = match !== null && match !== defaultPreset;
  const saveAs = (typed: string) => {
    const name = typed.trim();
    const decision = decideSaveName(presets, name);
    if (decision === "invalid") return;
    if (decision === "replace") return setPrompt({ kind: "replace", name });
    if (decision === "full") return setPrompt({ kind: "full" });
    save({ name, values });
    setPrompt(none);
  };
  return (
    <div className="grid min-w-0 gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <label htmlFor="detection-preset" className="text-sm text-foreground">
          Preset
        </label>
        <select
          id="detection-preset"
          value={match ? String(all.indexOf(match)) : customValue}
          onChange={(event) => {
            const preset = all[Number(event.target.value)];
            if (preset) onApply(preset.values);
          }}
          className={selectClassName}
        >
          {all.map((preset, index) => (
            <option key={index} value={index}>
              {preset.name}
            </option>
          ))}
          {!match && (
            <option value={customValue} disabled>
              Custom
            </option>
          )}
        </select>
        {isSaved && (
          <IconButton
            label={`Delete preset ${match.name}`}
            onClick={() => setPrompt({ kind: "delete", name: match.name })}
          >
            <Trash2 className="size-4" />
          </IconButton>
        )}
        <button
          type="button"
          onClick={() => setPrompt({ kind: "naming" })}
          className={saveAsClassName}
        >
          Save as…
        </button>
      </div>
      {prompt.kind === "naming" && (
        <PresetNameField onSave={saveAs} onCancel={() => setPrompt(none)} />
      )}
      {prompt.kind === "replace" && (
        <InlineAlert
          message={`Replace “${prompt.name}”?`}
          confirmLabel="Replace"
          onConfirm={() => {
            save({ name: prompt.name, values });
            setPrompt(none);
          }}
          onCancel={() => setPrompt(none)}
        />
      )}
      {prompt.kind === "full" && (
        <InlineAlert
          message="You can keep 20 presets. Delete one to save another."
          confirmLabel={null}
          onConfirm={() => setPrompt(none)}
          onCancel={() => setPrompt(none)}
        />
      )}
      {prompt.kind === "delete" && (
        <InlineAlert
          message={`Delete “${prompt.name}”?`}
          confirmLabel="Delete"
          onConfirm={() => {
            remove(prompt.name);
            setPrompt(none);
          }}
          onCancel={() => setPrompt(none)}
        />
      )}
    </div>
  );
};

export default PresetPicker;
